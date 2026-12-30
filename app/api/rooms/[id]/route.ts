import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { getSessionUserId } from "@/lib/server-auth";

function unconfigured() {
  return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
}

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/rooms/[id] — load one owned session incl. board state. */
export async function GET(_request: Request, { params }: Ctx) {
  if (!isDbConfigured()) return unconfigured();
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const db = getDb();
  const [row] = await db
    .select()
    .from(schema.sessions)
    .where(and(eq(schema.sessions.id, id), eq(schema.sessions.userId, userId)))
    .limit(1);

  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({
    id: row.id,
    title: row.title || "Family",
    client: row.clientLabel || "",
    intention: row.intention || "",
    updatedAt: row.updatedAt.toISOString(),
    boardVersion: row.boardVersion,
    boardState: row.boardState,
    status: row.status,
    startedAt: row.startedAt?.toISOString() ?? null,
    endedAt: row.endedAt?.toISOString() ?? null,
  });
}

/** PUT /api/rooms/[id] { boardState } — autosave: stores state, bumps version. */
export async function PUT(request: Request, { params }: Ctx) {
  if (!isDbConfigured()) return unconfigured();
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body.boardState !== "object" || !body.boardState) {
    return NextResponse.json({ error: "boardState required" }, { status: 400 });
  }

  const { id } = await params;
  const db = getDb();
  const [row] = await db
    .update(schema.sessions)
    .set({
      // Closing words are written only by PATCH; an autosave must not overwrite them.
      boardState: sql`${JSON.stringify(body.boardState)}::jsonb || case when jsonb_exists(${schema.sessions.boardState}, 'closing') then jsonb_build_object('closing', ${schema.sessions.boardState}->'closing') else '{}'::jsonb end`,
      boardVersion: sql`${schema.sessions.boardVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(and(eq(schema.sessions.id, id), eq(schema.sessions.userId, userId)))
    .returning({ updatedAt: schema.sessions.updatedAt, boardVersion: schema.sessions.boardVersion });

  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ updatedAt: row.updatedAt.toISOString(), boardVersion: row.boardVersion });
}

/** PATCH /api/rooms/[id] { closing } — the facilitator's closing words on the summary. */
export async function PATCH(request: Request, { params }: Ctx) {
  if (!isDbConfigured()) return unconfigured();
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (typeof body?.closing !== "string" || body.closing.length > 4000) {
    return NextResponse.json({ error: "closing required (max 4000)" }, { status: 400 });
  }

  const { id } = await params;
  const db = getDb();
  const [row] = await db
    .update(schema.sessions)
    .set({
      boardState: sql`coalesce(${schema.sessions.boardState}, '{}'::jsonb) || jsonb_build_object('closing', ${body.closing}::text)`,
    })
    .where(and(eq(schema.sessions.id, id), eq(schema.sessions.userId, userId)))
    .returning({ id: schema.sessions.id });

  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ saved: true });
}

/** DELETE /api/rooms/[id] — delete one owned session (snapshots/notes cascade). */
export async function DELETE(_request: Request, { params }: Ctx) {
  if (!isDbConfigured()) return unconfigured();
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const db = getDb();
  const [row] = await db
    .delete(schema.sessions)
    .where(and(eq(schema.sessions.id, id), eq(schema.sessions.userId, userId)))
    .returning({ id: schema.sessions.id });

  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
