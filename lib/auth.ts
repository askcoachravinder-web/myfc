import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins";
import { getDb, schema } from "./db";
import { signInEmail } from "./sign-in-email";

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
      // 15 min (the email says so too): BA default is 5 min, too tight when switching mail app/device.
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
            ...signInEmail(url),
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
