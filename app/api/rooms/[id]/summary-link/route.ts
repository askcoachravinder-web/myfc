import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { getOwnedSession, getSessionUserId } from "@/lib/server-auth";

function unconfigured() {
  return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
}

type Ctx = { params: Promise<{ id: string }> };

/** Unguessable share token (128 bits from two UUIDs). Edge-safe on Workers. */
function newToken(): string {
  return crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
}

function linkPath(token: string) {
  return `/summary?t=${token}`;
}

/** GET — current share-link state for an owned, ended session. */
export async function GET(_request: Request, { params }: Ctx) {
  if (!isDbConfigured()) return unconfigured();
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const room = await getOwnedSession(userId, id);
  if (!room) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const active = Boolean(room.summaryToken) && !room.summaryRevokedAt;
  return NextResponse.json({
    active,
    status: room.status,
    url: active ? linkPath(room.summaryToken as string) : null,
  });
}

/**
 * POST — create the client share link (idempotent while active: returns the
 * existing link instead of rotating). Only for ended sessions: the summary
 * is the post-session client view.
 */
export async function POST(_request: Request, { params }: Ctx) {
  if (!isDbConfigured()) return unconfigured();
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const room = await getOwnedSession(userId, id);
  if (!room) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (room.status !== "ended") {
    return NextResponse.json({ error: "not_ended", status: room.status }, { status: 409 });
  }
  if (room.summaryToken && !room.summaryRevokedAt) {
    return NextResponse.json({ url: linkPath(room.summaryToken), created: false });
  }

  const token = newToken();
  const db = getDb();
  await db
    .update(schema.sessions)
    .set({ summaryToken: token, summaryRevokedAt: null })
    .where(eq(schema.sessions.id, id));

  return NextResponse.json({ url: linkPath(token), created: true });
}

/** DELETE — revoke: token cleared, so existing links die immediately. */
export async function DELETE(_request: Request, { params }: Ctx) {
  if (!isDbConfigured()) return unconfigured();
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const room = await getOwnedSession(userId, id);
  if (!room) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const db = getDb();
  await db
    .update(schema.sessions)
    .set({ summaryToken: null, summaryRevokedAt: new Date() })
    .where(eq(schema.sessions.id, id));

  return NextResponse.json({ revoked: true });
}
