"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const PENDING = "myfc:signin"; // phones may reload this page while the person is in their mail app
const LIFE = 15 * 60_000; // same as expiresIn in lib/auth.ts
const RESEND_AFTER = 30;

type Failure = { status?: number; code?: string };

function explain(err: Failure) {
  if (err.status === 429) return "Too many tries. Wait a minute, then try again.";
  if (err.code === "OTP_EXPIRED") return "That code has expired. Send a new one below.";
  if (err.code === "TOO_MANY_ATTEMPTS") return "Too many wrong codes. Send a new one below.";
  if (err.code === "INVALID_OTP") return "That code isn’t right. Check the newest email and try again.";
  if (err.code === "INVALID_EMAIL") return "Check the email address and try again.";
  return "Something went wrong. Check your connection and try again.";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code" | "local">("email");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [wait, setWait] = useState(0);
  const working = useRef(false);
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const p = JSON.parse(sessionStorage.getItem(PENDING) ?? "null");
      if (p?.email && Date.now() - p.at < LIFE) {
        setEmail(p.email);
        setStep("code");
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (step === "code") codeInput.current?.focus();
  }, [step]);

  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  /** Runs one request at a time and shows what went wrong. */
  const run = async (job: () => Promise<void>) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError("");
    setNote("");
    try {
      await job();
    } catch (e) {
      setError(explain((e ?? {}) as Failure));
    }
    working.current = false;
    setBusy(false);
  };

  const send = (again: boolean) =>
    run(async () => {
      const clean = email.trim();
      const { authClient } = await import("@/lib/auth-client");
      const { error } = await authClient.emailOtp.sendVerificationOtp({ email: clean, type: "sign-in" });
      if (error?.status === 503) {
        // No database connected (local copy of the app): rooms stay in this browser.
        localStorage.setItem("myfc:user", JSON.stringify({ email: clean }));
        setStep("local");
        setTimeout(() => router.push("/dashboard"), 600);
        return;
      }
      if (error) throw error;
      sessionStorage.setItem(PENDING, JSON.stringify({ email: clean, at: Date.now() }));
      setEmail(clean);
      setCode("");
      setStep("code");
      setWait(RESEND_AFTER);
      if (again) {
        setNote("New code sent. Older codes no longer work.");
        codeInput.current?.focus();
      }
    });

  const verify = (otp: string) =>
    run(async () => {
      const { signIn } = await import("@/lib/auth-client");
      const { error } = await signIn.emailOtp({ email, otp });
      if (error) {
        codeInput.current?.select();
        throw error;
      }
      sessionStorage.removeItem(PENDING);
      setNote("Signed in. Opening your rooms…");
      router.push("/dashboard");
    });

  const typeCode = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    setError("");
    if (digits.length === 6 && digits !== code) verify(digits);
  };

  const changeEmail = () => {
    sessionStorage.removeItem(PENDING);
    setStep("email");
    setCode("");
    setError("");
    setNote("");
  };

  return (
    <main className="pagewrap">
      <div className="card signin">
        <h1>{step === "code" ? "Enter your code" : "Welcome to MyFC"}</h1>
        {step === "local" && <p role="status"><b>Welcome. Taking you to your rooms…</b></p>}
        {step === "email" && (
          <form onSubmit={(e) => { e.preventDefault(); send(false); }}>
            <p>We’ll email you a code to enter here.</p>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            {error && <p className="err" role="alert">{error}</p>}
            <button className="primary" type="submit" disabled={busy}>{busy ? "Sending…" : "Send me a code"}</button>
          </form>
        )}
        {step === "code" && (
          <form onSubmit={(e) => { e.preventDefault(); if (code.length === 6) verify(code); else setError("Enter all 6 digits."); }}>
            <p>We sent it to <b>{email}</b>. It expires in 15 minutes.</p>
            <div className="field">
              <label htmlFor="code">6-digit code</label>
              <input ref={codeInput} id="code" className="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => typeCode(e.target.value)} aria-invalid={!!error} aria-describedby="code-msg" />
            </div>
            <div id="code-msg">
              {error && <p className="err" role="alert">{error}</p>}
              {note && <p role="status">{note}</p>}
            </div>
            <button className="primary" type="submit" disabled={busy}>{busy ? "One moment…" : "Sign in"}</button>
            <div className="signin-more">
              <button type="button" disabled={busy || wait > 0} onClick={() => send(true)}>{wait ? `Send a new code in ${wait}s` : "Send a new code"}</button>
              <button type="button" disabled={busy} onClick={changeEmail}>Change email</button>
            </div>
            <p className="hint">No email yet? Look in your spam folder.</p>
          </form>
        )}
      </div>
    </main>
  );
}
