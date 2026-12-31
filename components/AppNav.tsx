"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "@/components/home/Brand";

const LINKS = [["/dashboard", "Your rooms"], ["/room", "Board"], ["/summary", "Summary"], ["/login", "Sign in"]];

/** The app's top bar. The home page has its own, and the board has none. */
export function AppNav() {
  const path = usePathname();
  if (path === "/" || path === "/room") return null;
  return (
    <nav className="appnav" aria-label="MyFC">
      <Brand id="app" href="/" />
      {LINKS.map(([href, name]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{name}</Link>
      ))}
    </nav>
  );
}
