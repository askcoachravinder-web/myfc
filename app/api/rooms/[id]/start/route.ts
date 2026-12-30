import { NextResponse } from "next/server";
import { and, count, eq } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { planLimits } from "@/lib/plans";
import { getOwnedSession, getSessionUserId } from "@/lib/server-auth";

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/rooms/[id]/start — begin the timed session server-side.
 * Plan gate: free plan blocks once included ended sessions are used up;
 * wallet blocks at empty balance. Idempotent while already live.
 * (Limits in lib/plans.ts — pricing rework pending, see that file.)
 */
export async function POST(_request: Request, { params }: Ctx) {
  if (!isDbConfigured()) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const db = getDb();
  const room = await getOwnedSession(userId, id);
  if (!room) return NextResponse.json({ error: "not_found" }, { status: 404 });

  if (room.status === "live" && room.startedAt) {
    return NextResponse.json({ status: "live", startedAt: room.startedAt.toISOString() });
  }

  const [u] = await db
    .select({
      plan: schema.user.plan,
      flexMinutesBalance: schema.user.flexMinutesBalance,
      isSuperuser: schema.user.isSuperuser,
    })
    .from(schema.user)
    .where(eq(schema.user.id, userId))
    .limit(1);
  const plan = u?.plan ?? "free";
  const limits = planLimits(plan);

  // Superusers (owner accounts) bypass plan gates entirely.
  if (!u?.isSuperuser && plan === "wallet" && (u?.flexMinutesBalance ?? 0) <= 0) {
    return NextResponse.json({ error: "wallet_empty" }, { status: 403 });
  }

  if (!u?.isSuperuser && Number.isFinite(limits.includedSessions)) {
    const [{ value: endedCount }] = await db
      .select({ value: count() })
      .from(schema.sessions)
      .where(and(eq(schema.sessions.userId, userId), eq(schema.sessions.status, "ended")));
    // endedCount includes this room if it was previously ended — restarting it
    // after hitting the cap is exactly what the gate must block.
    if (endedCount >= limits.includedSessions) {
      return NextResponse.json(
        { error: "free_limit_reached", plan, includedSessions: limits.includedSessions },
        { status: 403 }
      );
    }
  }

  const startedAt = new Date();
  await db
    .update(schema.sessions)
    .set({ status: "live", startedAt, endedAt: null })
    .where(eq(schema.sessions.id, id));

  return NextResponse.json({ status: "live", startedAt: startedAt.toISOString(), plan });
}
