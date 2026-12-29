"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { TokenSvg } from "@/components/TokenSvg";
import { defaultReps, listRooms, loadRoom, type RoomData } from "@/lib/store";

function SummaryInner() {
  const params = useSearchParams();
  const [data, setData] = useState<RoomData | null>(null);
  const [title, setTitle] = useState("Family");
  const [intention, setIntention] = useState("Find my place with Mum");

  useEffect(() => {
    const id = params.get("id");
    const rooms = listRooms();
    const room = id ? rooms.find((r) => r.id === id) : rooms[0];
    if (room) {
      setTitle(room.title);
      if (room.intention) setIntention(room.intention);
      setData(loadRoom(room.id));
    }
    if (!data && !room) {
      setData({ reps: defaultReps(), snaps: [], moves: 0, sessNotes: "", skin: "linen" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const reps = data?.reps?.length ? data.reps : defaultReps();
  const snaps = useMemo(() => {
    if (data?.snaps?.length) return data.snaps;
    return [{ name: "Beginning", state: reps }];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  return (
    <main className="pagewrap">
      <div className="sumgrid">
        <div className="card">
          <small style={{ fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--accent)" }}>
            Session summary · shareable, no account needed
          </small>
          <h2 className="serif" style={{ fontSize: 34, margin: "6px 0" }}>“{intention}”</h2>
          <p style={{ color: "var(--muted)" }}>Session: {title}</p>
          <div className="miniboard" style={{ minHeight: 280 }} aria-label="Final constellation board">
            <div className="boardtext" style={{ left: "36%", bottom: "9%" }}>where I belong</div>
            {reps.map((r) => (
              <div
                key={r.id}
                title={r.label}
                style={{
                  position: "absolute",
                  left: `${r.x}%`,
                  top: `${r.y}%`,
                  transform: `translate(-50%,-50%) rotate(${r.rot}deg)`,
                  width: Math.round((52 * r.size) / 100),
                  height: Math.round((52 * r.size) / 100),
                }}
              >
                <TokenSvg kind={r.kind} color={r.c} />
              </div>
            ))}
          </div>
          <h3 className="serif" style={{ marginTop: 18 }}>Closing words from your facilitator</h3>
          <p>“Notice how your place didn’t move as far as you expected — it was Mum who turned. Carry that image with you this week, and we’ll look again at what has settled.”</p>
          {data?.sessNotes ? (
            <>
              <h3 className="serif">Facilitator notes</h3>
              <p style={{ color: "var(--muted)" }}>{data.sessNotes}</p>
            </>
          ) : null}
          <div className="row">
            <button className="primary" onClick={() => window.print()}>Print / Save PDF</button>
            <Link href="/room">
              <button>← Back to board</button>
            </Link>
            <Link href="/dashboard">
              <button>Your rooms</button>
            </Link>
          </div>
        </div>
        <div>
          <div className="card">
            <h3 className="serif">How the constellation moved</h3>
            <ul className="log">
              <li><b>Beginning</b> — Daughter placed far from Mother, facing away.</li>
              <li><b>Set up</b> — Mother turned toward Grandmother; tension reported.</li>
              <li><b>Turning point</b> — Mother turned to face Daughter; Daughter moved one step closer.</li>
              <li><b>Resolution</b> — Father moved beside Mother; Daughter centred, facing them both.</li>
            </ul>
            <p>
              <small>Generated from the session snapshot story — facts only, interpretation stays with your facilitator.</small>
            </p>
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h3 className="serif">Snapshot story</h3>
            <div className="snaps" style={{ marginTop: 10 }}>
              {snaps.map((s, i) => (
                <span className="snap" key={i} style={{ cursor: "default" }}>
                  <span className="dots">
                    {s.state.map((r) => (
                      <i key={r.id} style={{ left: `${r.x}%`, top: `${r.y}%`, background: r.c }} />
                    ))}
                  </span>
                  <small>{s.name}</small>
                </span>
              ))}
            </div>
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h3 className="serif">Next steps</h3>
            <p>
              <small>Revisit next session — “target vs actual” comparison uses these snapshots.</small>
            </p>
            <Link href="/">
              <button style={{ width: "100%" }}>See plans — Free · Wallet · Pro</button>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function SummaryPage() {
  return (
    <Suspense fallback={<main className="pagewrap">Loading summary…</main>}>
      <SummaryInner />
    </Suspense>
  );
}
