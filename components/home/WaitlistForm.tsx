"use client";

import { useState } from "react";
import s from "./home.module.css";

type State = "idle" | "sending" | "done" | "invalid" | "failed";

const MESSAGE: Record<State, string> = {
  idle: "One email when plans open. Nothing else.",
  sending: "Saving…",
  done: "You’re on the list. We’ll write when plans open.",
  invalid: "That email doesn’t look complete. Check it and try again.",
  failed: "Your email wasn’t saved. Check your connection and try again.",
};

export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === "sending") return;
    const form = e.currentTarget;
    const website = new FormData(form).get("website");
    const input = form.elements.namedItem("email") as HTMLInputElement;
    if (!email.trim() || !input.validity.valid) {
      setState("invalid");
      input.focus();
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });
      if (res.ok) {
        setEmail("");
        setState("done");
      } else setState(res.status === 400 ? "invalid" : "failed");
    } catch {
      setState("failed");
    }
  };

  const bad = state === "invalid" || state === "failed";
  return (
    <form className={s.notify} id="waitlist" onSubmit={submit} noValidate>
      <label htmlFor="waitEmail">Hear when plans open</label>
      <div className={s.notifyRow}>
        <input
          id="waitEmail" name="email" type="email" required autoComplete="email" placeholder="you@practice.com"
          value={email} aria-invalid={state === "invalid"} aria-describedby="waitMsg"
          onChange={(e) => { setEmail(e.target.value); if (state !== "sending") setState("idle"); }}
        />
        <button className={`${s.btn} ${s.primary}`} type="submit" disabled={state === "sending"}>Join the waitlist</button>
      </div>
      <input className={s.trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <p id="waitMsg" role="status" className={bad ? s.bad : state === "done" ? s.good : undefined}>{MESSAGE[state]}</p>
    </form>
  );
}
