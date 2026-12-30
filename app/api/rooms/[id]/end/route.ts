import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { roundUp5 } from "@/lib/plans";
import { getOwnedSession, getSessionUserId } from "@/lib/server-auth";

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/rooms/[id]/end { liveSeconds } — end the timed session server-side.
 * Billed minutes = client-accumulated live seconds (pauses excluded), capped
 * at wall-clock elapsed since started_at (+60s slack), rounded up to 5 min.
 * Writes one credit_ledger debit (idempotent per session) and, for wallet
 * plans, decrements flexMinutesBalance. Never un-ends a session.
 */
export async function POST(request: Request, { params }: Ctx) {
  if (!isDbConfigured()) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const db = getDb();
  const room = await getOwnedSession(userId, id);
  if (!room) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const liveSecondsRaw = Number(body?.liveSeconds);
  const liveSeconds = Number.isFinite(liveSecondsRaw) && liveSecondsRaw > 0 ? liveSecondsRaw : 0;

  // Already ended: return the recorded outcome (idempotent retry).
  if (room.status === "ended" && room.endedAt) {
    const [ledger] = await db
      .select({ deltaMinutes: schema.creditLedger.deltaMinutes })
      .from(schema.creditLedger)
      .where(
        and(
          eq(schema.creditLedger.userId, userId),
          eq(schema.creditLedger.ref, room.id),
          eq(schema.creditLedger.reason, "session_debit")
        )
      )
      .limit(1);
    return NextResponse.json({
      status: "ended",
      endedAt: room.endedAt.toISOString(),
      billedMinutes: ledger ? -ledger.deltaMinutes : 0,
      alreadyEnded: true,
    });
  }

  if (!room.startedAt) {
    // Facilitator ended from prep without ever starting the timer:
    // record the end (enables summary share links), bill nothing.
    const now = new Date();
    await db
      .update(schema.sessions)
      .set({ status: "ended", endedAt: now })
      .where(eq(schema.sessions.id, id));
    return NextResponse.json({
      status: "ended",
      endedAt: now.toISOString(),
      billedMinutes: 0,
      notStarted: true,
    });
  }

  const now = new Date();
  const wallSeconds = Math.max(0, (now.getTime() - room.startedAt.getTime()) / 1000);
  const billedSeconds = Math.min(liveSeconds, wallSeconds + 60);
  const billedMinutes = roundUp5(billedSeconds / 60);

  await db
    .update(schema.sessions)
    .set({ status: "ended", endedAt: now })
    .where(eq(schema.sessions.id, id));

  // One ledger debit per session (retry-safe).
  const [existing] = await db
    .select({ id: schema.creditLedger.id })
    .from(schema.creditLedger)
    .where(
      and(
        eq(schema.creditLedger.userId, userId),
        eq(schema.creditLedger.ref, room.id),
        eq(schema.creditLedger.reason, "session_debit")
      )
    )
    .limit(1);

  const [u] = await db
    .select({ plan: schema.user.plan, isSuperuser: schema.user.isSuperuser })
    .from(schema.user)
    .where(eq(schema.user.id, userId))
    .limit(1);

  // Superusers: sessions are timed/recorded but never debited.
  if (!existing && billedMinutes > 0 && !u?.isSuperuser) {
    await db.insert(schema.creditLedger).values({
      userId,
      deltaMinutes: -billedMinutes,
      reason: "session_debit",
      ref: room.id,
    });
    // Balance only moves for wallet plans; free/pro usage is ledger-only.
    if (u?.plan === "wallet") {
      await db
        .update(schema.user)
        .set({ flexMinutesBalance: sql`${schema.user.flexMinutesBalance} - ${billedMinutes}` })
        .where(eq(schema.user.id, userId));
    }
  }

  return NextResponse.json({
    status: "ended",
    endedAt: now.toISOString(),
    billedMinutes,
    liveMinutes: Math.round((billedSeconds / 60) * 10) / 10,
  });
}
