import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { emailOTP } from "better-auth/plugins";
import { getDb, schema } from "./db";
import { signInEmail } from "./sign-in-email";

/**
 * Better Auth (sign-in with an emailed 6-digit code) over Neon via Drizzle.
 * Requires DATABASE_URL + BETTER_AUTH_SECRET. The /api/auth route guards
 * unconfigured deploys with 503 so the MVP keeps working on localStorage.
 *
 * Code delivery via Resend (RESEND_API_KEY + a verified sending
 * domain, RESEND_FROM). Until the key exists, codes are logged server-side only.
 */
export const auth = betterAuth({
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema,
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "https://myfc.work",
  // Cloudflare sets this header itself, so visitors can't fake it to dodge the limits below.
  advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] } },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 900, // 15 min; the email and the sign-in page say so too
      allowedAttempts: 5,
      rateLimit: { window: 60, max: 5 },
      storeOTP: "hashed",
      sendVerificationOTP: async ({ email, otp, type }) => {
        if (type !== "sign-in") return; // the app has no passwords or email changes
        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey) {
          console.log(`[auth] sign-in code for ${email} (no RESEND_API_KEY set): ${otp}`);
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
            ...signInEmail(otp),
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
