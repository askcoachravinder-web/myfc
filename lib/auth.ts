import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins";
import { getDb, schema } from "./db";

/**
 * Better Auth (magic-link sign-in) over Neon via Drizzle.
 * Requires DATABASE_URL + BETTER_AUTH_SECRET. The /api/auth route guards
 * unconfigured deploys with 503 so the MVP keeps working on localStorage.
 *
 * Magic-link email delivery via Resend (RESEND_API_KEY + a verified sending
 * domain, RESEND_FROM). Until the key exists, links are logged server-side only.
 */
export const auth = betterAuth({
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema,
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "https://myfc.work",
  plugins: [
    magicLink({
      // 15 min: BA default is 5 min, too tight when switching mail app/device.
      expiresIn: 900,
      sendMagicLink: async ({ email, url }) => {
        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey) {
          console.log(`[auth] magic link for ${email} (no RESEND_API_KEY set): ${url}`);
          return;
        }
        const from = process.env.RESEND_FROM ?? "MyFC <login@myfc.work>";
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [email],
            subject: "Your MyFC sign-in link",
            html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto">
              <h1 style="font-size:24px">Welcome to MyFC</h1>
              <p>Click below to sign in. This link expires soon and can only be used once.</p>
              <p><a href="${url}" style="display:inline-block;background:#B5502A;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Sign in to MyFC</a></p>
              <p style="color:#666;font-size:13px">Or paste this link into your browser:<br><a href="${url}">${url}</a></p>
              <p style="color:#666;font-size:13px">If you didn't request this, you can ignore this email.</p>
            </div>`,
            text: `Sign in to MyFC (link expires soon, single use):\n\n${url}\n\nIf you didn't request this, ignore this email.`,
          }),
        });
        if (!res.ok) {
          const detail = await res.text().catch(() => "");
          console.error(`[auth] Resend send failed (${res.status}) for ${email}: ${detail}`);
          throw new Error(`Failed to send sign-in email (${res.status})`);
        }
      },
    }),
  ],
});
