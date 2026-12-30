import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/db";

/**
 * Better Auth handler. Until Neon is connected (DATABASE_URL unset) this returns
 * 503 instead of crashing — the login page then falls back to MVP localStorage mode.
 */
async function handler(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { error: "auth_not_configured", message: "Database is not connected yet (database phase pending)." },
      { status: 503 }
    );
  }
  const { auth } = await import("@/lib/auth");
  const { toNextJsHandler } = await import("better-auth/next-js");
  return toNextJsHandler(auth).GET(request);
}

async function postHandler(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { error: "auth_not_configured", message: "Database is not connected yet (database phase pending)." },
      { status: 503 }
    );
  }
  const { auth } = await import("@/lib/auth");
  const { toNextJsHandler } = await import("better-auth/next-js");
  return toNextJsHandler(auth).POST(request);
}

export const GET = handler;
export const POST = postHandler;
