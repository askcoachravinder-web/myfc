import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";

type Ctx = { params: Promise<{ token: string }> };

type BoardRep = { notes?: string };

/**
 * GET /api/summary/[token] — public, read-only client summary by share token.
 * No auth. Unknown and revoked tokens both 404 (no oracle for which).
 * Per-rep facilitator notes are stripped from the public payload.
 */
export async function GET(_request: Request, { params }: Ctx) {
  if (!isDbConfigured()) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const { token } = await params;
  if (!token || token.length < 32) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const db = getDb();
  const [row] = await db
    .select()
    .from(schema.sessions)
    .where(
      and(
        eq(schema.sessions.summaryToken, token),
        isNull(schema.sessions.summaryRevokedAt)
      )
    )
    .limit(1);

  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const boardState = (row.boardState ?? {}) as { reps?: BoardRep[] };
  const reps = Array.isArray(boardState.reps)
    ? boardState.reps.map(({ notes: _notes, ...rep }) => rep)
    : boardState.reps;
  const snaps = Array.isArray(
    (row.boardState as { snaps?: { state?: BoardRep[] }[] })?.snaps
  )
    ? ((row.boardState as { snaps: { state?: BoardRep[] }[] }).snaps ?? []).map((s) => ({
        ...s,
        state: Array.isArray(s.state)
          ? s.state.map(({ notes: _notes, ...rep }) => rep)
          : s.state,
      }))
    : (row.boardState as { snaps?: unknown })?.snaps;

  return NextResponse.json({
    title: row.title || "Family",
    client: row.clientLabel || "",
    intention: row.intention || "",
    endedAt: row.endedAt?.toISOString() ?? null,
    boardState: { ...boardState, reps, snaps },
  });
}
