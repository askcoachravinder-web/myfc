import type { Metadata } from "next";
import Link from "next/link";
import { ReloadOnMissingFile } from "@/components/ReloadOnMissingFile";
import { UpdateNotice } from "@/components/UpdateNotice";
import "./globals.css";

export const metadata: Metadata = {
  title: "MyFC — Systemic Constellations online",
  description:
    "A calm constellation board for facilitators working over Zoom or Meet. Place representatives, turn them, step into their view — then send your client a summary.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <ReloadOnMissingFile />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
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
        {children}
        <UpdateNotice />
      </body>
    </html>
  );
}
