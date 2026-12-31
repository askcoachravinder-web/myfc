"use client";

import Link from "next/link";
import { useState } from "react";
import { Brand } from "./Brand";
import { HomeIcon } from "./HomeIcon";
import s from "./home.module.css";

export function HomeNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <nav
      className={`${s.nav} ${open ? s.open : ""}`} aria-label="MyFC"
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      <Brand id="nav" />
      <div className={s.navLinks} id="homeLinks">
        <a href="#how" onClick={close}>How it works</a>
        <a href="#features" onClick={close}>Features</a>
        <a href="#pricing" onClick={close}>Pricing</a>
        <Link href="/dashboard" onClick={close}>Your rooms</Link>
        <Link href="/login" onClick={close}>Sign in</Link>
      </div>
      <a className={`${s.btn} ${s.primary} ${s.small}`} href="#waitlist" onClick={close}>Join the waitlist</a>
      <button
        type="button" className={s.menuBtn} aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open} aria-controls="homeLinks" onClick={() => setOpen(!open)}
      >
        <HomeIcon n={open ? "close" : "menu"} />
      </button>
    </nav>
  );
}
