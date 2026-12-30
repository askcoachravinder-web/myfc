import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { publicBoardState } from "@/lib/public-summary";

type Ctx = { params: Promise<{ token: string }> };

/**
 * GET /api/summary/[token] — public, read-only client summary by share token.
 * No auth. Unknown and revoked tokens both 404 (no oracle for which).
 * Private notes never leave the server: see publicBoardState.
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

  return NextResponse.json({
    title: row.title || "Family",
    client: row.clientLabel || "",
    intention: row.intention || "",
    endedAt: row.endedAt?.toISOString() ?? null,
    boardState: publicBoardState(row.boardState),
  });
}
