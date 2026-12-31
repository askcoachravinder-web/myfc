"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** The app's top bar. The home page has its own. */
export function AppNav() {
  if (usePathname() === "/") return null;
  return (
    <nav className="appnav" aria-label="MyFC">
      <b className="logo">
        <Link href="/" style={{ font: "inherit", color: "inherit" }}>
          My<span>FC</span>
        </Link>
      </b>
      <Link href="/dashboard">Dashboard</Link>
      <Link href="/room">Board</Link>
      <Link href="/summary">Summary</Link>
      <Link href="/login">Sign in</Link>
    </nav>
  );
}
