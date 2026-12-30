import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { getSessionUserId } from "@/lib/server-auth";

function unconfigured() {
  return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
}

/** GET /api/rooms — list the signed-in user's sessions (RoomIndex shape). */
export async function GET() {
  if (!isDbConfigured()) return unconfigured();
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = getDb();
  const rows = await db
    .select({
      id: schema.sessions.id,
      title: schema.sessions.title,
      clientLabel: schema.sessions.clientLabel,
      intention: schema.sessions.intention,
      updatedAt: schema.sessions.updatedAt,
    })
    .from(schema.sessions)
    .where(eq(schema.sessions.userId, userId))
    .orderBy(desc(schema.sessions.updatedAt));

  return NextResponse.json({
    rooms: rows.map((r) => ({
      id: r.id,
      title: r.title || "Family",
      client: r.clientLabel || "",
      intention: r.intention || "",
      updatedAt: r.updatedAt.toISOString(),
    })),
  });
}

/** POST /api/rooms { title, clientLabel, intention, boardState } — create a session. */
export async function POST(request: Request) {
  if (!isDbConfigured()) return unconfigured();
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body.boardState !== "object" || !body.boardState) {
    return NextResponse.json({ error: "boardState required" }, { status: 400 });
  }

  const db = getDb();
  const [row] = await db
    .insert(schema.sessions)
    .values({
      userId,
      title: typeof body.title === "string" ? body.title : "Family",
      clientLabel: typeof body.clientLabel === "string" ? body.clientLabel : "",
      intention: typeof body.intention === "string" ? body.intention : "",
      boardState: body.boardState,
    })
    .returning({ id: schema.sessions.id, updatedAt: schema.sessions.updatedAt });

  return NextResponse.json({ id: row.id, updatedAt: row.updatedAt.toISOString() }, { status: 201 });
}
