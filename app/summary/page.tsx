"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RepGlyph, glyphSize, isGlyphKind } from "@/components/RepGlyph";
import { TokenSvg } from "@/components/TokenSvg";
import {
  createSummaryLink,
  defaultReps,
  fetchPublicSummary,
  getSummaryLink,
  isCloudRoomId,
  listRooms,
  loadRoom,
  loadRoomFromCloud,
  revokeSummaryLink,
  type RoomData,
} from "@/lib/store";

function SummaryInner() {
  const params = useSearchParams();
  const token = params.get("t");
  const [data, setData] = useState<RoomData | null>(null);
  const [title, setTitle] = useState("Family");
  const [intention, setIntention] = useState("Find my place with Mum");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [publicFailed, setPublicFailed] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  useEffect(() => {
    // Public client view: /summary?t=<token> — no account, read-only.
    if (token) {
      fetchPublicSummary(token).then((pub) => {
        if (!pub) {
          setPublicFailed(true);
          return;
        }
        setTitle(pub.title);
        if (pub.intention) setIntention(pub.intention);
        setData(pub.boardState);
      });
      return;
    }
    const id = params.get("id");
    if (id) setRoomId(id);
    const rooms = listRooms();
    const room = id ? rooms.find((r) => r.id === id) : rooms[0];
    if (room) {
      setRoomId(room.id);
      setTitle(room.title);
      if (room.intention) setIntention(room.intention);
      setData(loadRoom(room.id));
    } else if (id && isCloudRoomId(id)) {
      // Signed in on another device: no local copy — load from Neon.
      setRoomId(id);
      loadRoomFromCloud(id).then((cloud) => {
        if (!cloud) return;
        if (cloud.title) setTitle(cloud.title);
        if (cloud.intention) setIntention(cloud.intention);
        setData(cloud.data);
      });
    }
    if (!data && !room && !id) {
      setData({ reps: defaultReps(), snaps: [], moves: 0, sessNotes: "", skin: "linen" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, token]);

  // Owner share-link state for cloud rooms.
  useEffect(() => {
    if (token || !roomId || !isCloudRoomId(roomId)) return;
    getSummaryLink(roomId).then((link) => {
      if (link) setShareStatus(link.status);
      if (link?.active) setShareUrl(link.url);
    });
  }, [token, roomId]);

  const onCreateShareLink = async () => {
    if (!roomId) return;
    setShareBusy(true);
    setShareMsg(null);
    const { url, error } = await createSummaryLink(roomId);
    setShareBusy(false);
    if (url) {
      setShareUrl(url);
      setShareStatus("ended");
    } else if (error === "not_ended") {
      setShareMsg(
        "This session hasn’t ended yet. On the board, press End & summary → first, then come back here to create the link."
      );
    } else {
      setShareMsg(
        "Could not create a share link — you must be signed in as this room’s owner. Sign in, reopen this summary, and try again."
      );
    }
  };

  const onCopyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareMsg("Link copied — send it to your client.");
    } catch {
      setShareMsg("Copy failed — select the link above and copy it manually.");
    }
  };

  const onRevokeShareLink = async () => {
    if (!roomId || !window.confirm("Revoke this share link? The old link will stop working immediately.")) {
      return;
    }
    setShareBusy(true);
    const ok = await revokeSummaryLink(roomId);
    setShareBusy(false);
    if (ok) {
      setShareUrl(null);
      setShareMsg("Link revoked — the old link no longer works. Create a new one any time.");
    } else {
      setShareMsg("Revoke failed — please try again.");
    }
  };

  const reps = data ? data.reps ?? [] : defaultReps();
  const snaps = useMemo(() => {
    if (data?.snaps?.length) return data.snaps;
    return [{ name: "Beginning", state: reps }];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  if (token && publicFailed) {
    return (
      <main className="pagewrap">
        <div className="card" style={{ maxWidth: 560, margin: "40px auto" }}>
          <h2 className="serif">This summary link no longer works</h2>
          <p style={{ color: "var(--muted)" }}>
            The link may have been revoked by your facilitator, or it may be mistyped.
            Please ask them for a fresh link.
          </p>
          <Link href="/">
            <button>Go to MyFamilyConstellations home</button>
          </Link>
        </div>
      </main>
    );
  }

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
            {reps.map((r) =>
              isGlyphKind(r) ? (
                <div
                  key={r.id}
                  title={r.label || undefined}
                  style={{
                    position: "absolute",
                    left: `${r.x}%`,
                    top: `${r.y}%`,
                    transform: `translate(-50%,-50%) rotate(${r.rot}deg)`,
                    ...glyphSize(r),
                  }}
                >
                  <RepGlyph r={r} />
                </div>
              ) : r.kind === "line" ? (
                <div
                  key={r.id}
                  title={r.label}
                  style={{
                    position: "absolute",
                    left: `${r.x}%`,
                    top: `${r.y}%`,
                    transform: `translate(-50%,-50%) rotate(${r.rot}deg)`,
                    width: Math.round(1.7 * r.size),
                    height: 5,
                    borderRadius: 999,
                    background: r.c,
                  }}
                />
              ) : (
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
              )
            )}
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
            {!token && (
              <>
                <Link href="/room">
                  <button>← Back to board</button>
                </Link>
                <Link href="/dashboard">
                  <button>Your rooms</button>
                </Link>
              </>
            )}
          </div>
          {!token && (
            <div
              className="card"
              style={{ marginTop: 16, background: "var(--card-alt, transparent)" }}
              aria-label="Client share link"
            >
              <h3 className="serif" style={{ marginTop: 0 }}>Share with your client</h3>
              {!(roomId && isCloudRoomId(roomId)) ? (
                <p style={{ color: "var(--muted)", marginBottom: 0 }}>
                  <small>
                    Share links work on your signed-in cloud rooms: open a room from your{" "}
                    <Link href="/dashboard">dashboard</Link>, press <b>End &amp; summary</b>{" "}
                    on the board, and this card will offer a private client link to that
                    summary (no account needed for your client to view it).
                  </small>
                </p>
              ) : (
                <>
              <p style={{ color: "var(--muted)", marginTop: 0 }}>
                <small>
                  A private link to this summary — no account needed to view. Anyone with
                  the link can open it, so send it only to your client. Revoking stops it
                  working immediately.
                </small>
              </p>
              {shareUrl ? (
                <>
                  <input
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.target.select()}
                    style={{ width: "100%", padding: "8px 10px", marginBottom: 8 }}
                    aria-label="Client summary link"
                  />
                  <div className="row">
                    <button className="primary" onClick={onCopyShareLink}>Copy link</button>
                    <button onClick={onRevokeShareLink} disabled={shareBusy}>
                      Revoke link
                    </button>
                  </div>
                </>
              ) : shareStatus && shareStatus !== "ended" ? (
                <>
                  <p style={{ color: "var(--muted)", marginTop: 0 }}>
                    <small>
                      This session is still <b>{shareStatus}</b> — a client link can be
                      created once it has ended. On the board, press{" "}
                      <b>End &amp; summary →</b>, then return here.
                    </small>
                  </p>
                  <Link href={`/room?id=${roomId}`}>
                    <button>Open the board</button>
                  </Link>
                </>
              ) : (
                <button className="primary" onClick={onCreateShareLink} disabled={shareBusy}>
                  {shareBusy ? "Creating…" : "Create client share link"}
                </button>
              )}
                </>
              )}
              {shareMsg && <p style={{ marginBottom: 0 }}><small>{shareMsg}</small></p>}
            </div>
          )}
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
