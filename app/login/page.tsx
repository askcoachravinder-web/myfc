"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [emailed, setEmailed] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim();
    if (!clean) return;
    try {
      // Database phase (Better Auth + Neon): real magic link when connected.
      const { signIn } = await import("@/lib/auth-client");
      const res = await signIn.magicLink({ email: clean, callbackURL: "/dashboard" });
      if (res?.error) throw res.error;
      setEmailed(true);
      setSent(true);
      return;
    } catch {
      // Auth backend not connected yet (503) — MVP local sign-in fallback.
      localStorage.setItem("myfc:user", JSON.stringify({ email: clean }));
      setSent(true);
      setTimeout(() => router.push("/dashboard"), 600);
    }
  };

  return (
    <main className="pagewrap">
      <div className="card" style={{ maxWidth: 440, margin: "40px auto" }}>
        <h1 className="serif" style={{ fontSize: 30 }}>Welcome to MyFC</h1>
        <p style={{ color: "var(--muted)" }}>
          Sign in with your email — we’ll send you a magic link.
        </p>
        {sent ? (
          emailed ? (
            <p><b>Check your email for your sign-in link.</b></p>
          ) : (
            <p><b>Welcome — taking you to your dashboard…</b></p>
          )
        ) : (
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <button className="primary" type="submit" style={{ width: "100%", padding: 12 }}>
              Continue with email →
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
