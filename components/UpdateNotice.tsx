"use client";

import { useEffect, useState } from "react";

const MINE = process.env.NEXT_PUBLIC_VERSION;
const EVERY = 10 * 60 * 1000;

/**
 * Phones keep tabs open for days and may show a stored copy of a page. This asks the site
 * which version is live: a page that was old when it opened reloads itself once; a page
 * already in use only offers to, so nobody is interrupted in a session.
 */
export function UpdateNotice() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let last = 0;
    const check = async (opening: boolean) => {
      if (document.visibilityState !== "visible" || Date.now() - last < 15000) return;
      last = Date.now();
      try {
        const r = await fetch("/api/version", { cache: "no-store" });
        const live = r.ok ? ((await r.json()) as { version?: string }).version : undefined;
        if (!live || !MINE) return;
        if (live === MINE) return setReady(false);
        const key = `myfc:updated:${live}`;
        if (opening && !sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, "1"); // once per version, never in a loop
          location.reload();
        } else setReady(true);
      } catch { /* offline: ask again later */ }
    };
    void check(true);
    const again = () => void check(false);
    const t = setInterval(again, EVERY);
    document.addEventListener("visibilitychange", again);
    window.addEventListener("pageshow", again);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", again);
      window.removeEventListener("pageshow", again);
    };
  }, []);

  if (!ready) return null;
  return (
    <div className="update" role="status">
      <span>A new version is ready</span>
      <button onClick={() => location.reload()}>Update</button>
    </div>
  );
}
