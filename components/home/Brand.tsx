import Link from "next/link";
import s from "./home.module.css";

/** The supplied mark and name. `id` keeps the gradient's name unique on the page. */
export function Brand({ id, href = "#top" }: { id: string; href?: string }) {
  return (
    <Link className={s.brand} href={href} aria-label={href === "/" ? "MyFC home" : "MyFC, top of page"}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 17 12 4l7 13" stroke={`url(#mark-${id})`} strokeWidth="1.6" />
        <circle cx="5" cy="17" r="2.2" fill="#8b5cf6" />
        <circle cx="12" cy="4" r="2.2" fill="#0ea5e9" />
        <circle cx="19" cy="17" r="2.2" fill="#14b8a6" />
        <defs>
          <linearGradient id={`mark-${id}`} x1="5" y1="17" x2="19" y2="4" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7c3aed" /><stop offset="1" stopColor="#14b8a6" />
          </linearGradient>
        </defs>
      </svg>
      <span>My<em>FC</em></span>
    </Link>
  );
}
