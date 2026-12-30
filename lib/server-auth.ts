import { headers } from "next/headers";

/**
 * Server-side session helper for API routes. Returns the signed-in user's id
 * or null. Auth module is imported lazily so builds without DATABASE_URL
 * (local demo mode) don't touch the DB at import time.
 */
/** Load a session row owned by the user (null if missing/not owned). */
export async function getOwnedSession(userId: string, roomId: string) {
  const { getDb, schema } = await import("./db");
  const { and, eq } = await import("drizzle-orm");
  const db = getDb();
  const [row] = await db
    .select()
    .from(schema.sessions)
    .where(and(eq(schema.sessions.id, roomId), eq(schema.sessions.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function getSessionUserId(): Promise<string | null> {
  const { isDbConfigured } = await import("./db");
  if (!isDbConfigured()) return null;
  const { auth } = await import("./auth");
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user?.id ?? null;
}
