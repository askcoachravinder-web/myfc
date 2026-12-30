export const dynamic = "force-dynamic";

/** The version now live. Open tabs compare it with their own (see UpdateNotice). */
export function GET() {
  return Response.json({ version: process.env.NEXT_PUBLIC_VERSION }, { headers: { "Cache-Control": "no-store" } });
}
