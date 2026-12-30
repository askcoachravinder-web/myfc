"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RepGlyph, glyphSize, isGlyphKind } from "@/components/RepGlyph";
import { TokenSvg } from "@/components/TokenSvg";
import {
  createRoomInCloud,
  createSummaryLink,
  defaultReps,
  deleteRoomLocal,
  endRoomInCloud,
  fetchPublicSummary,
  flushCloudSync,
  getSummaryLink,
  isCloudRoomId,
  listRooms,
  loadRoom,
  loadRoomFromCloud,
  revokeSummaryLink,
  saveClosingInCloud,
  saveClosingLocal,
  saveRoom,
  saveRoomIndex,
  type RoomData,
} from "@/lib/store";
import { useSession } from "@/lib/auth-client";
import { movementStory, snapName } from "@/lib/story";

function SummaryInner() {
  const params = useSearchParams();
  const token = params.get("t");
  const [data, setData] = useState<RoomData | null>(null);
  const [title, setTitle] = useState("");
  const [intention, setIntention] = useState("");
  const [closing, setClosing] = useState("");
  const [closingState, setClosingState] = useState<"" | "saving" | "saved" | "local" | "failed">("");
  const closingPending = useRef<{ id: string; text: string } | null>(null);
  const closingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closingTouched = useRef(false);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [publicFailed, setPublicFailed] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  /** Session status on the server; null until known. */
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);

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
        setClosing(pub.boardState.closing ?? "");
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
      const local = loadRoom(room.id);
      setData(local);
      setClosing(local?.closing ?? "");
    }
    const openId = room?.id ?? id;
    if (openId && isCloudRoomId(openId)) {
      const localTs = room && loadRoom(openId) ? new Date(room.updatedAt).getTime() : 0;
      // Arriving from the board: let its last save finish before reading the cloud copy.
      flushCloudSync(openId).then(() => loadRoomFromCloud(openId)).then((cloud) => {
        if (!cloud) return;
        if (cloud.title) setTitle(cloud.title);
        if (cloud.intention) setIntention(cloud.intention);
        // Show what the client will get: the cloud copy, unless this browser is ahead of it.
        if (new Date(cloud.updatedAt).getTime() > localTs) setData(cloud.data);
        if (!closingTouched.current && cloud.data.closing !== undefined) setClosing(cloud.data.closing);
      });
    }
    if (!room && !id) {
      setTitle("Sample session");
      setIntention("Find my place with Mum");
      setData({ reps: defaultReps(), snaps: [], moves: 0, sessNotes: "", skin: "linen" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, token]);

  // Owner share-link state for cloud rooms.
  useEffect(() => {
    if (token || !roomId || !isCloudRoomId(roomId)) return;
    let cancelled = false;
    getSummaryLink(roomId).then((link) => {
      if (cancelled) return;
      if (link === "signed_out" || !link) {
        setShareStatus(link ?? "unknown");
        return;
      }
      setShareStatus(link.status);
      if (link.active) setShareUrl(link.url);
    });
    return () => {
      cancelled = true;
    };
  }, [token, roomId]);

  const flushClosing = async () => {
    if (closingTimer.current) clearTimeout(closingTimer.current);
    const job = closingPending.current;
    if (!job) return;
    closingPending.current = null;
    const local = saveClosingLocal(job.id, job.text);
    const cloud = await saveClosingInCloud(job.id, job.text);
    if (!closingPending.current) setClosingState(cloud ? "saved" : local ? "local" : "failed");
  };

  const onClosingChange = (text: string) => {
    setClosing(text);
    closingTouched.current = true;
    if (!roomId) return;
    closingPending.current = { id: roomId, text };
    setClosingState("saving");
    if (closingTimer.current) clearTimeout(closingTimer.current);
    closingTimer.current = setTimeout(() => void flushClosing(), 800);
  };

  /** One press: save to the account if needed, end if needed, then create the link. */
  const onCreateShareLink = async () => {
    if (!roomId) return;
    setShareBusy(true);
    setShareMsg(null);
    const fail = (msg: string) => {
      setShareMsg(msg);
      setShareBusy(false);
    };
    await flushClosing();
    let id = roomId;
    let status = shareStatus;
    if (!isCloudRoomId(id)) {
      const room = listRooms().find((r) => r.id === id);
      const board = loadRoom(id);
      const cloudId = board ? await createRoomInCloud(room?.title ?? title, room?.client ?? "", room?.intention ?? intention, board) : null;
      if (!cloudId || !board) return fail("Couldn’t save this session to your account. Check your connection and try again.");
      saveRoomIndex([
        { id: cloudId, title: room?.title ?? title, client: room?.client ?? "", intention: room?.intention ?? intention, updatedAt: new Date().toISOString() },
        ...listRooms(),
      ]);
      // Remove the browser-only original only once the copy is stored here as well.
      if (saveRoom(cloudId, board)) deleteRoomLocal(id);
      id = cloudId;
      status = "prep";
      setRoomId(cloudId);
      if (closing.trim()) setClosingState("saved"); // the words went up with the room
      setShareStatus(status);
      window.history.replaceState(null, "", `/summary?id=${cloudId}`);
    }
    if (status === "unknown") {
      // Never end a session the button didn't say it would end.
      const link = await getSummaryLink(id);
      if (!link) return fail("Couldn’t reach the server. Check your connection and try again.");
      status = link === "signed_out" ? link : link.status;
      setShareStatus(status);
      if (status !== "ended") return setShareBusy(false);
    }
    if (status !== "ended") {
      // Same clock as reopening the board: time since the session was started.
      const started = (await loadRoomFromCloud(id))?.startedAt;
      const secs = started ? Math.max(0, Math.floor((Date.now() - new Date(started).getTime()) / 1000)) : 0;
      if (!(await endRoomInCloud(id, secs))) return fail("Couldn’t end the session on the server, so there is no link yet. Check your connection and try again.");
      setShareStatus("ended");
    }
    const { url, error } = await createSummaryLink(id);
    if (url) {
      setShareUrl(url);
      setShareStatus("ended");
      setShareBusy(false);
    } else if (error === "unauthorized") {
      setShareStatus("signed_out");
      setShareBusy(false);
    } else fail("Couldn’t create the link. Check your connection and try again.");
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

  const reps = data?.reps ?? [];
  const story = useMemo(() => movementStory(data?.snaps ?? [], data?.reps ?? []), [data]);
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
            Session summary
          </small>
          <h2 className="serif" style={{ fontSize: 34, margin: "6px 0" }}>{intention ? `“${intention}”` : title || "Your session"}</h2>
          {intention && title && <p style={{ color: "var(--muted)" }}>Session: {title}</p>}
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
          {closing.trim() && (
            <div className={token ? undefined : "printonly"}>
              <h3 className="serif" style={{ marginTop: 18 }}>Closing words from your facilitator</h3>
              <p style={{ whiteSpace: "pre-wrap" }}>{closing}</p>
            </div>
          )}
          {!token && roomId && (
            <div className="noprint" style={{ margin: "18px 0" }}>
              <label htmlFor="closing"><h3 className="serif" style={{ margin: 0 }}>Your closing words</h3></label>
              <textarea
                id="closing" rows={4} maxLength={4000} style={{ marginTop: 8 }}
                placeholder="A few words for your client to take with them"
                value={closing}
                onChange={(e) => onClosingChange(e.target.value)}
                onBlur={() => void flushClosing()}
              />
              <small role="status">
                {closingState === "saving" ? "Saving…"
                  : closingState === "saved" ? "Saved. Your client sees this on their link."
                  : closingState === "local" ? "Saved in this browser only. Sign in to show it on a client link."
                  : closingState === "failed" ? "Not saved. Check your connection and sign-in, then type again."
                  : "Your client sees this. Leave it empty to hide the section."}
              </small>
            </div>
          )}
          {!token && data?.sessNotes ? (
            <div className="noprint">
              <h3 className="serif">Your private notes</h3>
              <p style={{ color: "var(--muted)", whiteSpace: "pre-wrap" }}>{data.sessNotes}</p>
              <p><small>Only you see these. They are not on the client link or the printout.</small></p>
            </div>
          ) : null}
          <div className="row noprint">
            <button className="primary" onClick={() => window.print()}>Print / Save PDF</button>
            {!token && (
              <>
                <Link href={roomId ? `/room?id=${roomId}` : "/room"}>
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
              className="card noprint"
              style={{ marginTop: 16, background: "var(--card-alt, transparent)" }}
              aria-label="Client share link"
            >
              <h3 className="serif" style={{ marginTop: 0 }}>Share with your client</h3>
              {shareUrl ? (
                <>
                  <p style={{ color: "var(--muted)", marginTop: 0 }}>
                    <small>Anyone with this link can open the summary, so send it only to your client. They don’t need an account.</small>
                  </p>
                  <input
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.target.select()}
                    style={{ width: "100%", padding: "8px 10px", marginBottom: 8 }}
                    aria-label="Client summary link"
                  />
                  <div className="row">
                    <button className="primary" onClick={onCopyShareLink}>Copy link</button>
                    <button onClick={onRevokeShareLink} disabled={shareBusy}>Revoke link</button>
                  </div>
                </>
              ) : !roomId ? (
                <p style={{ color: "var(--muted)", margin: 0 }}>
                  <small>This is a sample. Open one of <Link href="/dashboard">your rooms</Link> to share its summary.</small>
                </p>
              ) : shareStatus === "signed_out" || (!isCloudRoomId(roomId) && !signedIn) ? (
                <>
                  <p style={{ color: "var(--muted)", marginTop: 0 }}>
                    <small>
                      {isCloudRoomId(roomId)
                        ? "You’re signed out. Sign in, then open this summary again from Your rooms to create the link."
                        : "This session is saved only in this browser. Sign in here, then open its summary again from Your rooms to create a private link."}
                    </small>
                  </p>
                  <Link href="/login"><button className="primary">Sign in</button></Link>
                </>
              ) : isCloudRoomId(roomId) && shareStatus === null ? (
                <p style={{ color: "var(--muted)", margin: 0 }}><small>Checking the link…</small></p>
              ) : (
                <>
                  <p style={{ color: "var(--muted)", marginTop: 0 }}>
                    <small>Creates a private link to this summary. Your client doesn’t need an account, and you can switch it off any time.</small>
                  </p>
                  <button className="primary" onClick={onCreateShareLink} disabled={shareBusy}>
                    {shareBusy ? "Creating…"
                      : !isCloudRoomId(roomId) ? "Save to your account and create link"
                      : shareStatus === "live" || shareStatus === "prep" ? "End session and create link"
                      : "Create client share link"}
                  </button>
                </>
              )}
              {shareMsg && <p style={{ marginBottom: 0 }}><small>{shareMsg}</small></p>}
            </div>
          )}
        </div>
        <div>
          {(story.length > 0 || !token) && (
            <div className="card">
              <h3 className="serif">How the constellation moved</h3>
              {story.length ? (
                <>
                  <ul className="log">
                    {story.map((s, i) => (
                      <li key={i}><b>{s.name}</b> — {s.facts.join(". ")}.</li>
                    ))}
                  </ul>
                  <p><small>Taken from the snapshots: what changed place or turned, without interpretation.</small></p>
                </>
              ) : (
                <p><small>No snapshots in this session. Take one at each step on the board and the movements are listed here.</small></p>
              )}
            </div>
          )}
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
                  <small>{snapName(s, i)}</small>
                </span>
              ))}
            </div>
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
