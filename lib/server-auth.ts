import { headers } from "next/headers";

/**
 * Server-side session helper for API routes. Returns the signed-in user's id
 * or null. Auth module is imported lazily so builds without DATABASE_URL
 * (local demo mode) don't touch the DB at import time.
 */
export async function getSessionUserId(): Promise<string | null> {
  const { isDbConfigured } = await import("./db");
  if (!isDbConfigured()) return null;
  const { auth } = await import("./auth");
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user?.id ?? null;
}
