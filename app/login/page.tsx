"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    // MVP placeholder: real magic-link auth (Better Auth + Neon) lands with the database phase.
    localStorage.setItem("myfc:user", JSON.stringify({ email: email.trim() }));
    setSent(true);
    setTimeout(() => router.push("/dashboard"), 600);
  };

  return (
    <main className="pagewrap">
      <div className="card" style={{ maxWidth: 440, margin: "40px auto" }}>
        <h1 className="serif" style={{ fontSize: 30 }}>Welcome to MyFC</h1>
        <p style={{ color: "var(--muted)" }}>
          Sign in with your email — we’ll send you a magic link. (MVP build: sign-in is stored
          locally in this browser; account emails arrive with the database phase.)
        </p>
        {sent ? (
          <p><b>Welcome — taking you to your dashboard…</b></p>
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
