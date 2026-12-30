import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins";
import { getDb, schema } from "./db";

/**
 * Better Auth (magic-link sign-in) over Neon via Drizzle.
 * Requires DATABASE_URL + BETTER_AUTH_SECRET. The /api/auth route guards
 * unconfigured deploys with 503 so the MVP keeps working on localStorage.
 *
 * Magic-link email delivery (Resend) is stubbed until RESEND_API_KEY exists:
 * links are logged server-side only. Wire Resend here before inviting users.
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
      sendMagicLink: async ({ email, url }) => {
        if (process.env.RESEND_API_KEY) {
          // TODO(resend): send { url } to { email } once Resend is configured.
          console.log(`[auth] magic link for ${email}: configured sender pending Resend wiring`);
        } else {
          console.log(`[auth] magic link for ${email} (no RESEND_API_KEY set): ${url}`);
        }
      },
    }),
  ],
});
