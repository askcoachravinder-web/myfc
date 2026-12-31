import { NextResponse } from "next/server";
import { getDb, isDbConfigured, schema } from "@/lib/db";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** POST /api/waitlist { email } — remember who to write to when plans open. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !EMAIL.test(email)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }
  // Hidden field that people never see: only bots fill it in.
  if (body.website) return NextResponse.json({ ok: true });
  if (!isDbConfigured()) return NextResponse.json({ error: "db_not_configured" }, { status: 503 });

  try {
    // Same answer for a repeat, so the form never reveals who is on the list.
    await getDb().insert(schema.waitlist).values({ email }).onConflictDoNothing();
  } catch (e) {
    console.error("[waitlist] save failed", e instanceof Error ? e.name : "unknown error");
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
