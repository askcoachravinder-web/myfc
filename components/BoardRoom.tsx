"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { TokenSvg } from "@/components/TokenSvg";
import {
  COLORS,
  endRoomInCloud,
  isCloudRoomId,
  listRooms,
  loadRoom,
  loadRoomFromCloud,
  saveRoom,
  startRoomInCloud,
  type Rep,
  type RepKind,
  type Snapshot,
} from "@/lib/store";

const SNAP_NAMES = ["Beginning", "Set up", "Mother turns", "Turning point", "Resolution", "Integration"];
const PHASES = ["Arrive", "Clarify", "Set up", "Explore", "Resolve", "Integrate"];
const SKINS = ["linen", "forest", "slate"];
const TOKEN_DEFS: { kind: RepKind; c: string; label: string }[] = [
  { kind: "person", c: "#7FD08A", label: "Circle" },
  { kind: "child", c: "#2456C8", label: "Square" },
  { kind: "neutral", c: "#1F1F1F", label: "Triangle" },
  { kind: "object", c: "#D93A2B", label: "Diamond" },
];
const LINE_DEF: { kind: RepKind; c: string; label: string } = {
  kind: "line",
  c: "#2B2620",
  label: "Line",
};

type Drag =
  | { mode: "move"; id: number; dx: number; dy: number; sx: number; sy: number }
  | { mode: "rot"; id: number }
  | { mode: "resize"; id: number; sx: number; sy: number; start: number }
  | { mode: "pan"; sx: number; sy: number; px: number; py: number };

export default function BoardRoom({ roomId }: { roomId: string }) {
  const [reps, setRepsState] = useState<Rep[]>([]);
  const [sel, setSel] = useState<number>(0);
  const [snaps, setSnaps] = useState<Snapshot[]>([]);
  const [moves, setMoves] = useState(0);
  const [blind, setBlind] = useState(false);
  const [skin, setSkin] = useState("linen");
  const [phase, setPhase] = useState(2);
  const [phasesOpen, setPhasesOpen] = useState(true);
  const [secs, setSecs] = useState(0);
  const [running, setRunning] = useState(false);
  const [sessNotes, setSessNotes] = useState("");
  const [zoomVal, setZoomVal] = useState(100);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [panMode, setPanMode] = useState(false);
  const [idle, setIdle] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [ctx, setCtx] = useState<{ x: number; y: number } | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [dupCount, setDupCount] = useState(1);
  const [boxMin, setBoxMin] = useState(false);
  const [boxPos, setBoxPos] = useState({ x: 14, y: 14 });
  const [showGround, setShowGround] = useState(false);
  const [breathWord, setBreathWord] = useState("breathe in");
  const [toastMsg, setToastMsg] = useState("");
  const [saveState, setSaveState] = useState("just now");
  const [loaded, setLoaded] = useState(false);

  const serverStartedRef = useRef(false);
  const repsRef = useRef(reps);
  const selRef = useRef(sel);
  const seqRef = useRef(100);
  const histRef = useRef<string[]>([]);
  const futureRef = useRef<string[]>([]);
  const dragRef = useRef<Drag | null>(null);
  const lastTapRef = useRef({ id: 0, t: 0 });
  const boardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editDoneRef = useRef(false);

  selRef.current = sel;

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 2400);
  }, []);

  const applyReps = useCallback((next: Rep[]) => {
    repsRef.current = next;
    setRepsState(next);
  }, []);

  const pushHist = useCallback(() => {
    histRef.current.push(JSON.stringify(repsRef.current));
    if (histRef.current.length > 60) histRef.current.shift();
    futureRef.current = [];
  }, []);

  const selRep = reps.find((r) => r.id === sel);

  /* ---------- load + autosave (localStorage instant paint; cloud hydrates if newer) ---------- */
  useEffect(() => {
    const saved = loadRoom(roomId);
    if (saved) {
      // Respect saved state exactly — an emptied board stays empty.
      applyReps(saved.reps ?? []);
      setSnaps(saved.snaps || []);
      setMoves(saved.moves || 0);
      setSessNotes(saved.sessNotes || "");
      setSkin(saved.skin || "linen");
      setSel(0);
    }
    setLoaded(true);
    let cancelled = false;
    loadRoomFromCloud(roomId).then((cloud) => {
      if (cancelled || !cloud) return;
      const localIdx = listRooms().find((r) => r.id === roomId);
      const localTs = localIdx ? new Date(localIdx.updatedAt).getTime() : 0;
      if (new Date(cloud.updatedAt).getTime() > localTs) {
        applyReps(Array.isArray(cloud.data.reps) ? cloud.data.reps : []);
        setSnaps(cloud.data.snaps || []);
        setMoves(cloud.data.moves || 0);
        setSessNotes(cloud.data.sessNotes || "");
        setSkin(cloud.data.skin || "linen");
        setSel(0);
      }
      // Server-side live session: resume the clock from started_at (refresh-safe).
      if (cloud.status === "live" && cloud.startedAt) {
        serverStartedRef.current = true;
        setSecs(Math.max(0, Math.floor((Date.now() - new Date(cloud.startedAt).getTime()) / 1000)));
        setRunning(true);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      saveRoom(roomId, { reps, snaps, moves, sessNotes, skin });
      setSaveState("just now");
    }, 600);
    return () => clearTimeout(t);
  }, [loaded, roomId, reps, snaps, moves, sessNotes, skin]);

  /* ---------- session timer ---------- */
  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [running]);

  /* ---------- idle fade (6s): hide ring, palette, handles ---------- */
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const poke = () => {
      setIdle(false);
      clearTimeout(t);
      t = setTimeout(() => setIdle(true), 6000);
    };
    const evs = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"] as const;
    evs.forEach((e) => document.addEventListener(e, poke, { passive: true }));
    poke();
    return () => {
      evs.forEach((e) => document.removeEventListener(e, poke));
      clearTimeout(t);
    };
  }, []);

  /* ---------- grounding breath cycle ---------- */
  useEffect(() => {
    if (!showGround) return;
    const words = ["breathe in", "hold", "breathe out", "hold"];
    let i = 0;
    const iv = setInterval(() => {
      i = (i + 1) % 4;
      setBreathWord(words[i]);
    }, 2000);
    return () => clearInterval(iv);
  }, [showGround]);

  /* ---------- helpers ---------- */
  const undo = useCallback(() => {
    if (!histRef.current.length) return toast("Nothing to undo");
    futureRef.current.push(JSON.stringify(repsRef.current));
    const prev = JSON.parse(histRef.current.pop()!) as Rep[];
    applyReps(prev);
    setSel(prev[0]?.id ?? selRef.current);
  }, [applyReps, toast]);

  const redo = useCallback(() => {
    if (!futureRef.current.length) return toast("Nothing to redo");
    histRef.current.push(JSON.stringify(repsRef.current));
    applyReps(JSON.parse(futureRef.current.pop()!) as Rep[]);
  }, [applyReps, toast]);

  const duplicateSel = useCallback(() => {
    const r = repsRef.current.find((x) => x.id === selRef.current);
    if (!r) return;
    pushHist();
    const n: Rep = { ...r, id: ++seqRef.current, x: Math.min(94, r.x + 7), y: Math.min(92, r.y + 6), label: r.label + " II" };
    applyReps([...repsRef.current, n]);
    setSel(n.id);
    setMoves((m) => m + 1);
    toast(`Duplicated as ${n.label}`);
  }, [applyReps, pushHist, toast]);

  const bringFront = useCallback((id: number) => {
    const r = repsRef.current.find((x) => x.id === id);
    if (!r) return;
    pushHist();
    applyReps([...repsRef.current.filter((x) => x.id !== id), r]);
  }, [applyReps, pushHist]);

  const sendBack = useCallback((id: number) => {
    const r = repsRef.current.find((x) => x.id === id);
    if (!r) return;
    pushHist();
    applyReps([r, ...repsRef.current.filter((x) => x.id !== id)]);
  }, [applyReps, pushHist]);

  const deleteSel = useCallback(() => {
    if (!repsRef.current.some((x) => x.id === selRef.current)) return;
    pushHist();
    const next = repsRef.current.filter((x) => x.id !== selRef.current);
    applyReps(next);
    setSel(0);
    setMoves((m) => m + 1);
    toast("Representative removed");
  }, [applyReps, pushHist, toast]);

  const takeSnap = useCallback(() => {
    setSnaps((prev) => {
      const base = SNAP_NAMES[Math.min(prev.length, SNAP_NAMES.length - 1)];
      const name = prev.length >= SNAP_NAMES.length ? `${base} ${prev.length}` : base;
      const next = [...prev, { name, state: JSON.parse(JSON.stringify(repsRef.current)) as Rep[] }];
      toast(`Snapshot saved · “${name}”`);
      return next;
    });
  }, [toast]);

  const toolsOpenRef = useRef(false);
  const toolsBtnRef = useRef<HTMLButtonElement>(null);
  const [toolsPos, setToolsPos] = useState<{ x: number; y: number } | null>(null);
  const setTools = useCallback((open: boolean) => {
    if (open) {
      const r = toolsBtnRef.current?.getBoundingClientRect();
      if (r) setToolsPos({ x: r.left, y: r.bottom + 8 });
    }
    toolsOpenRef.current = open;
    setToolsOpen(open);
  }, []);
  const toggleTools = useCallback(
    (force?: boolean) => setTools(force !== undefined ? force : !toolsOpenRef.current),
    [setTools]
  );

  // Fixed-anchored panel: close if the page layout moves under it.
  useEffect(() => {
    if (!toolsOpen) return;
    const close = () => setTools(false);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [toolsOpen, setTools]);

  const setZoom = (v: number) => setZoomVal(Math.max(40, Math.min(220, Math.round(v))));

  /* ---------- keyboard shortcuts (same keys as Let's Constellate) ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "");
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === "d") { e.preventDefault(); duplicateSel(); return; }
        if (k === "z") { e.preventDefault(); undo(); return; }
        if (k === "b") { e.preventDefault(); sendBack(selRef.current); return; }
        if (k === "s") { e.preventDefault(); takeSnap(); return; }
        if (k === "e") { e.preventDefault(); toggleTools(); return; }
        if (k === "g") { e.preventDefault(); toast("Group: lasso-select reps first (full app)"); return; }
      }
      const r = repsRef.current.find((x) => x.id === selRef.current);
      if (!r) return;
      let handled = true;
      if (e.key === "ArrowLeft") r.rot -= 5;
      else if (e.key === "ArrowRight") r.rot += 5;
      else if (e.key === "ArrowUp") r.y = Math.max(6, r.y - 1.2);
      else if (e.key === "ArrowDown") r.y = Math.min(94, r.y + 1.2);
      else if (e.key === "Delete" || e.key === "Backspace") { deleteSel(); return; }
      else handled = false;
      if (handled) {
        e.preventDefault();
        applyReps([...repsRef.current]);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [applyReps, deleteSel, duplicateSel, sendBack, takeSnap, toggleTools, toast, undo]);

  /* ---------- board pointer handling: drag / rotate / resize / pan ---------- */
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const board = boardRef.current;
    if (!board) return;
    // Palette / context menu live inside the board: never deselect from them.
    if ((e.target as Element).closest?.(".floatpal, .ctxmenu")) return;
    const repEl = (e.target as Element).closest?.(".rep") as HTMLElement | null;
    if (!repEl) {
      if (panMode) {
        dragRef.current = { mode: "pan", sx: e.clientX, sy: e.clientY, px: panX, py: panY };
        board.setPointerCapture(e.pointerId);
        e.preventDefault();
      } else {
        // Tap/click on empty board: drop selection (palette hides with selRep).
        setSel(0);
      }
      return;
    }
    const id = +(repEl.dataset.id ?? 0);
    setSel(id);
    pushHist();
    const r = repsRef.current.find((x) => x.id === id);
    if (!r) return;
    if ((e.target as Element).closest?.("[data-rsz]")) {
      dragRef.current = { mode: "resize", id, sx: e.clientX, sy: e.clientY, start: r.size };
    } else if ((e.target as Element).closest?.("[data-rot]")) {
      dragRef.current = { mode: "rot", id };
    } else {
      const b = board.getBoundingClientRect();
      dragRef.current = {
        mode: "move", id,
        dx: ((e.clientX - b.left) / b.width) * 100 - r.x,
        dy: ((e.clientY - b.top) / b.height) * 100 - r.y,
        sx: e.clientX, sy: e.clientY,
      };
    }
    board.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const board = boardRef.current;
    if (!drag || !board) return;
    if (drag.mode === "pan") {
      setPanX(drag.px + (e.clientX - drag.sx));
      setPanY(drag.py + (e.clientY - drag.sy));
      return;
    }
    const r = repsRef.current.find((x) => x.id === drag.id);
    if (!r) return;
    const b = board.getBoundingClientRect();
    if (drag.mode === "move") {
      r.x = Math.min(96, Math.max(4, ((e.clientX - b.left) / b.width) * 100 - drag.dx));
      r.y = Math.min(94, Math.max(8, ((e.clientY - b.top) / b.height) * 100 - drag.dy));
    } else if (drag.mode === "resize") {
      r.size = Math.max(55, Math.min(180, Math.round(drag.start + ((e.clientX - drag.sx) + (e.clientY - drag.sy)) * 0.45)));
    } else {
      const cx = b.left + (b.width * r.x) / 100;
      const cy = b.top + (b.height * r.y) / 100;
      r.rot = Math.round((Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90);
    }
    applyReps([...repsRef.current]);
  };

  const openLabelEditor = (id: number) => {
    editDoneRef.current = false;
    setEditingId(id);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.mode === "pan") {
      // A tap (not a pan drag) on empty board also deselects.
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) setSel(0);
      dragRef.current = null;
      return;
    }
    const small = drag.mode === "move" && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6;
    const id = drag.id;
    const now = Date.now();
    const isDbl = small && lastTapRef.current.id === id && now - lastTapRef.current.t < 400;
    lastTapRef.current = small ? { id, t: now } : { id: 0, t: 0 };
    setMoves((m) => m + 1);
    setSaveState("just now");
    dragRef.current = null;
    if (isDbl) openLabelEditor(id);
  };

  const onContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    const repEl = (e.target as Element).closest?.(".rep") as HTMLElement | null;
    if (!repEl) return;
    e.preventDefault();
    const id = +(repEl.dataset.id ?? 0);
    setSel(id);
    const b = boardRef.current?.getBoundingClientRect();
    if (!b) return;
    setCtx({
      x: Math.max(4, Math.min(e.clientX - b.left, b.width - 215)),
      y: Math.max(4, Math.min(e.clientY - b.top, b.height - 255)),
    });
  };

  /* ---------- Rep Box ---------- */
  const addReps = (kind: RepKind, color: string, x: number, y: number, count: number) => {
    pushHist();
    const names: Record<RepKind, string> = { person: "Circle", child: "Square", neutral: "Triangle", object: "Diamond", line: "Line" };
    let last: Rep | null = null;
    const list = [...repsRef.current];
    for (let i = 0; i < count; i++) {
      const n: Rep = {
        id: ++seqRef.current, label: `${names[kind]} ${list.length + 1}`, kind, c: color,
        x: Math.min(94, x + i * 4), y: Math.min(92, y + i * 3), rot: 0,
        size: kind === "child" ? 70 : 100, notes: "",
      };
      list.push(n);
      last = n;
    }
    applyReps(list);
    if (last) setSel(last.id);
    setMoves((m) => m + 1);
    toast(`${count > 1 ? count + " reps" : last?.label} added — drag to place`);
  };

  const onBoxHeaderDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest?.("button")) return;
    const stage = stageRef.current;
    const box = e.currentTarget.parentElement;
    if (!stage || !box) return;
    const st = stage.getBoundingClientRect();
    const r = box.getBoundingClientRect();
    const dx = e.clientX - r.left;
    const dy = e.clientY - r.top;
    const move = (ev: PointerEvent) => {
      setBoxPos({
        x: Math.max(4, Math.min(st.width - 60, ev.clientX - st.left - dx)),
        y: Math.max(4, Math.min(st.height - 44, ev.clientY - st.top - dy)),
      });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    e.preventDefault();
  };

  const onBoardDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      const d = JSON.parse(e.dataTransfer.getData("text/plain")) as { kind: RepKind; c: string };
      const b = boardRef.current?.getBoundingClientRect();
      if (!b) return;
      addReps(
        d.kind, d.c,
        Math.max(4, Math.min(94, ((e.clientX - b.left) / b.width) * 100)),
        Math.max(6, Math.min(92, ((e.clientY - b.top) / b.height) * 100)),
        dupCount
      );
    } catch { /* foreign drag */ }
  };

  /* ---------- perspective preview (pure geometry over rep positions) ---------- */
  const perspItems = (() => {
    const me = selRep;
    if (!me) return [];
    return reps
      .filter((o) => o.id !== me.id)
      .map((o) => {
        const dx = o.x - me.x;
        const dy = (o.y - me.y) * 1.55;
        const dist = Math.hypot(dx, dy);
        const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
        const facing = me.rot - 90;
        const rel = ((ang - facing + 540) % 360) - 180;
        return { ...o, dist, rel };
      })
      .sort((a, b) => b.dist - a.dist)
      .slice(0, 7);
  })();

  const palLeft = (() => {
    const W = boardRef.current?.clientWidth || 760;
    const half = 180;
    if (!selRep) return 0;
    return Math.max(half, Math.min(W - half, (selRep.x / 100) * W));
  })();

  const clock = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  const shownSnaps = snaps.length ? snaps : [{ name: "Beginning", state: reps } as Snapshot];

  const toolAction = (t: string) => {
    toggleTools(false);
    if (t === "background") {
      const idx = SKINS.indexOf(skin);
      const nx = SKINS[(idx + 1) % SKINS.length];
      setSkin(nx);
      toast("Board background changed");
    } else if (t === "delete") deleteSel();
    else if (t === "group") toast("Group: lasso-select reps, then Group (full app)");
    else if (t === "ungroup") toast("Ungroup: select a group, then Ungroup (full app)");
    else toast(`${t[0].toUpperCase() + t.slice(1)} tool — in the full app`);
  };

  const commitLabel = (save: boolean, value: string) => {
    if (editDoneRef.current) return;
    editDoneRef.current = true;
    if (save) {
      const v = value.trim();
      const r = repsRef.current.find((x) => x.id === editingId);
      if (r && v && v !== r.label) {
        pushHist();
        r.label = v;
        applyReps([...repsRef.current]);
      }
    }
    setEditingId(null);
  };

  return (
    <section className="screen on roomwrap">
      <div className="app">
        {/* navbar — Let's Constellate order for switchers */}
        <div className="topbar">
          <Link href="/dashboard">
            <button>⌂ Home</button>
          </Link>
          <button id="undo" onClick={undo} title="Back Step — Ctrl+Z">↩</button>
          <button id="redo" onClick={redo} title="Forward Step">↪</button>
          <button onClick={() => bringFront(sel)} title="Bring rep to front">⤒ Front</button>
          <button onClick={() => sendBack(sel)} title="Send rep to back — Ctrl+B">⤓ Back</button>
          <span className="tools-wrap">
            <button ref={toolsBtnRef} id="btnTools" aria-haspopup="true" aria-expanded={toolsOpen} title="Tool Box — Ctrl+E" onClick={(e) => { e.stopPropagation(); toggleTools(); }}>
              🧰 Tools ▾
            </button>
            {toolsOpen && (
              <div
                className="tools-panel"
                id="toolsPanel"
                role="menu"
                aria-label="Tools"
                style={toolsPos ? { position: "fixed", top: toolsPos.y, left: toolsPos.x } : undefined}
              >
                <button data-tool="hand" onClick={() => toolAction("hand")}>✋ Hand <small>draw shapes</small></button>
                <button data-tool="text" onClick={() => toolAction("text")}>T Text</button>
                <button data-tool="shapes" onClick={() => toolAction("shapes")}>⬜ Shapes</button>
                <button data-tool="emoji" onClick={() => toolAction("emoji")}>🙂 Emoji</button>
                <button data-tool="image" onClick={() => toolAction("image")}>🖼 Image</button>
                <button data-tool="arrow" onClick={() => toolAction("arrow")}>➔ Arrow</button>
                <button data-tool="pen" onClick={() => toolAction("pen")}>✎ Pen</button>
                <button data-tool="brush" onClick={() => toolAction("brush")}>🖌 Brush</button>
                <div className="sep" />
                <button data-tool="background" onClick={() => toolAction("background")}>🎨 Board background</button>
                <button data-tool="delete" onClick={() => toolAction("delete")}>🗑 Delete</button>
                <button data-tool="group" onClick={() => toolAction("group")}>Group <small>Ctrl+G</small></button>
                <button data-tool="ungroup" onClick={() => toolAction("ungroup")}>Ungroup</button>
              </div>
            )}
          </span>
          <span className="row zoomwrap fitrow" aria-label="Zoom">
            <button onClick={() => setZoom(zoomVal - 10)} aria-label="Zoom out">−</button>
            <span id="zoomLabel">{zoomVal}%</span>
            <button onClick={() => setZoom(zoomVal + 10)} aria-label="Zoom in">+</button>
            <button onClick={() => { setPanX(0); setPanY(0); setZoom(100); }} title="Fit board">⛶</button>
          </span>
          <button
            id="btnPan"
            aria-pressed={panMode}
            className={panMode ? "on" : ""}
            title="Move the board"
            onClick={() => { setPanMode((p) => !p); toast(panMode ? "Pan off" : "Pan on — drag empty board to move it"); }}
          >
            ✋ Pan
          </button>
          <span className="row fitrow" style={{ marginLeft: "auto" }}>
            <button id="btnBlind" aria-pressed={blind} className={blind ? "on" : ""} title="Blind mode — hide all labels"
              onClick={() => { setBlind((b) => !b); toast(blind ? "Blind mode off" : "Blind mode on — labels hidden, even in exports"); }}>
              ◉ Blind
            </button>
            <button id="btnSnapTop" title="Session snapshot — Ctrl+S" onClick={takeSnap}>＋ Snapshot</button>
            <span className="timer" id="timer" aria-live="off" style={running ? { color: "var(--accent)", borderColor: "var(--accent)" } : undefined}>{clock}</span>
            <button className="primary" id="btnSession" onClick={async () => {
              if (running) { setRunning(false); toast("Timer paused"); return; }
              // First start of a cloud room is gated/recorded server-side (plan limits).
              if (!serverStartedRef.current && isCloudRoomId(roomId)) {
                const res = await startRoomInCloud(roomId);
                if (!res.ok) {
                  toast(
                    res.error === "free_limit_reached"
                      ? "Free sessions used — upgrade to start another"
                      : res.error === "wallet_empty"
                        ? "Wallet empty — top up to start a session"
                        : "Couldn't start the session on the server"
                  );
                  return;
                }
                serverStartedRef.current = true;
                if (res.startedAt) {
                  setSecs(Math.max(0, Math.floor((Date.now() - new Date(res.startedAt).getTime()) / 1000)));
                }
              }
              setRunning(true); toast("Session live — plan time now counting");
            }}>
              {running ? "⏸ Pause timer" : secs > 0 ? "▶ Resume session" : "▶ Start session"}
            </button>
            <button id="btnAccount" title="Account details and Settings" onClick={() => toast("Account details and Settings (full app)")}>⚙</button>
          </span>
        </div>

        <div className="subbar">
          <span className="sess"><b>Session — “Family”</b> <small>Client: S. · “Find my place with Mum”</small></span>
          <button className="ghost fit" id="btnPhases" aria-expanded={phasesOpen}
            onClick={() => setPhasesOpen((o) => !o)}>
            {phasesOpen ? "Phases ▾" : "Phases ▸"}
          </button>
          {phasesOpen && (
            <div className="phases" id="phases" role="tablist" aria-label="Session phase">
              {PHASES.map((p, i) => (
                <button key={p} className={`phase${i === phase ? " on" : ""}`} onClick={() => setPhase(i)}>{p}</button>
              ))}
            </div>
          )}
          <span className="row fitrow" style={{ marginLeft: "auto" }}>
            <button id="btnGround" onClick={() => setShowGround(true)}>Grounding</button>
            <Link href={`/summary?id=${roomId}`}>
              <button
                className="ghost"
                onClick={() => {
                  void endRoomInCloud(roomId, secs);
                }}
              >
                End &amp; summary →
              </button>
            </Link>
          </span>
        </div>

        <div className="work">
          {/* canvas */}
          <div className="stage" ref={stageRef}>
            <div className="repbox" id="repBox" style={{ left: boxPos.x, top: boxPos.y }} aria-label="Rep box">
              <div className="repbox-head" id="repBoxHead" onPointerDown={onBoxHeaderDown}>
                <b>Reps</b>
                <span className="repbox-dups" role="group" aria-label="Duplicates">
                  {[1, 2, 3].map((n) => (
                    <button key={n} data-dup={n} className={dupCount === n ? "on" : ""} onClick={() => setDupCount(n)}>×{n}</button>
                  ))}
                </span>
                <button id="repBoxMin" title="Minimise rep box" aria-expanded={!boxMin} onClick={() => setBoxMin((m) => !m)}>{boxMin ? "+" : "–"}</button>
              </div>
              {!boxMin && (
                <div className="repbox-body" id="repBoxBody">
                  <small className="repbox-group">Objects</small>
                  {TOKEN_DEFS.map((t) => (
                    <button
                      key={t.kind}
                      data-add={t.kind}
                      data-c={t.c}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", JSON.stringify({ kind: t.kind, c: t.c }));
                        e.dataTransfer.effectAllowed = "copy";
                      }}
                      onClick={() => addReps(t.kind, t.c, 35 + Math.random() * 25, 35 + Math.random() * 25, dupCount)}
                    >
                      <TokenSvg kind={t.kind} color={t.c} />
                      <span>{t.label}</span>
                    </button>
                  ))}
                  <button
                    data-add={LINE_DEF.kind}
                    data-c={LINE_DEF.c}
                    draggable
                    style={{ gridColumn: "1 / -1", flexDirection: "row", justifyContent: "center", gap: 8 }}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", JSON.stringify({ kind: LINE_DEF.kind, c: LINE_DEF.c }));
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    onClick={() => addReps(LINE_DEF.kind, LINE_DEF.c, 35 + Math.random() * 25, 35 + Math.random() * 25, dupCount)}
                  >
                    <span style={{ width: 52, height: 16, flex: "none" }}>
                      <TokenSvg kind={LINE_DEF.kind} color={LINE_DEF.c} />
                    </span>
                    <span>{LINE_DEF.label}</span>
                  </button>
                  <small>Click to add · drag onto board</small>
                </div>
              )}
            </div>

            <div
              className={`board ${skin}${blind ? " blind" : ""}${panMode ? " panning" : ""}${idle ? " idle" : ""}`}
              id="board"
              ref={boardRef}
              style={{ transform: `translate(${panX}px,${panY}px) scale(${zoomVal / 100})` }}
              aria-label="Constellation board. Drag representatives to move them."
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onContextMenu={onContextMenu}
              onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }}
              onDrop={onBoardDrop}
            >
              {reps.map((r) => (
                <div
                  key={r.id}
                  className={`rep${r.id === sel ? " sel" : ""}`}
                  data-id={r.id}
                  style={{ left: `${r.x}%`, top: `${r.y}%` }}
                  tabIndex={0}
                  role="button"
                  aria-label={r.label}
                  onClick={() => setSel(r.id)}
                >
                  <span className="rot" data-rot={r.id} title="Drag or click to turn">⟳</span>
                  <span className="rsz" data-rsz={r.id} title="Drag to resize" />
                  {r.kind === "line" ? (
                    <span
                      className="fig"
                      style={{
                        width: `${1.7 * r.size}px`,
                        height: 6,
                        borderRadius: 999,
                        background: r.c,
                        transform: `rotate(${r.rot}deg)`,
                      }}
                    />
                  ) : (
                    <span
                      className={`fig${r.kind === "child" ? " k-square" : ""}`}
                      style={{ width: (52 * r.size) / 100, height: (52 * r.size) / 100, transform: `rotate(${r.rot}deg)` }}
                    >
                      <TokenSvg kind={r.kind} color={r.c} />
                    </span>
                  )}
                  {editingId === r.id ? (
                    <input
                      className="lbl-edit"
                      defaultValue={r.label}
                      autoFocus
                      aria-label="Edit label"
                      style={{ width: Math.max(76, r.label.length * 7 + 28) }}
                      onFocus={(e) => e.currentTarget.select()}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => e.stopPropagation()}
                      onBlur={(e) => commitLabel(true, e.currentTarget.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); commitLabel(true, e.currentTarget.value); }
                        else if (e.key === "Escape") { e.preventDefault(); commitLabel(false, ""); }
                      }}
                    />
                  ) : (
                    <span className="lbl" onDoubleClick={(e) => { e.stopPropagation(); openLabelEditor(r.id); }}>{r.label}</span>
                  )}
                </div>
              ))}

              {selRep && (
                <div
                  className="floatpal"
                  id="floatPal"
                  role="group"
                  aria-label="Selected representative colour"
                  style={{
                    display: "flex",
                    left: palLeft,
                    top: `${selRep.y}%`,
                    transform: selRep.y < 24 ? "translate(-50%,78px)" : "translate(-50%,calc(-100% - 72px))",
                  }}
                >
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      className={`sw${selRep.c.toLowerCase() === c.toLowerCase() ? " on" : ""}`}
                      data-c={c}
                      style={{ background: c }}
                      aria-label={`Colour ${c}`}
                      onClick={() => {
                        const rr = repsRef.current.find((x) => x.id === selRef.current);
                        if (rr) { rr.c = c; applyReps([...repsRef.current]); }
                      }}
                    />
                  ))}
                  <span style={{ width: 1, height: 20, background: "var(--line)" }} aria-hidden="true" />
                  <span className="mixwrap">
                    <input
                      type="color"
                      id="customCol"
                      value={selRep.c}
                      title="Custom colour mixer — choose any colour"
                      aria-label="Custom colour mixer"
                      className={COLORS.some((c) => c.toLowerCase() === selRep.c.toLowerCase()) ? "" : "on"}
                      onInput={(e) => {
                        const rr = repsRef.current.find((x) => x.id === selRef.current);
                        if (rr) { rr.c = e.currentTarget.value; applyReps([...repsRef.current]); }
                      }}
                    />
                    <span className="plus">+</span>
                  </span>
                </div>
              )}

              {ctx && (
                <div className="ctxmenu" id="ctxMenu" style={{ left: ctx.x, top: ctx.y }} role="menu" aria-label="Representative actions">
                  <button data-act="dup" onClick={() => { setCtx(null); duplicateSel(); }}>Duplicate <span className="kbd">Ctrl+D</span></button>
                  <button data-act="front" onClick={() => { setCtx(null); bringFront(sel); }}>Bring to front</button>
                  <button data-act="back" onClick={() => { setCtx(null); sendBack(sel); }}>Send to back <span className="kbd">Ctrl+B</span></button>
                  <button data-act="viewas" onClick={() => { setCtx(null); toast(`Viewing as ${selRep?.label} — see Perspective preview`); document.querySelector(".persp")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}>👁 View as this rep</button>
                  <div className="sep" />
                  <button data-act="group" onClick={() => { setCtx(null); toast("Group: lasso-select reps, then Group (full app)"); }}>Group <span className="kbd">Ctrl+G</span></button>
                  <button data-act="ungroup" onClick={() => { setCtx(null); toast("Ungroup: select a group, then Ungroup (full app)"); }}>Ungroup</button>
                  <div className="sep" />
                  <button data-act="delete" onClick={() => { setCtx(null); deleteSel(); }}>Delete <span className="kbd">Del</span></button>
                </div>
              )}
            </div>
          </div>

          {/* right drawer */}
          <aside className="drawer" aria-label="Selected representative and notes" onPointerDown={(e) => e.stopPropagation()}>
            <div>
              <label htmlFor="repLabel">Selected representative</label>
              <div className="row" style={{ marginTop: 6 }}>
                <input
                  id="repLabel"
                  value={selRep?.label ?? ""}
                  onChange={(e) => {
                    const rr = repsRef.current.find((x) => x.id === selRef.current);
                    if (rr) { rr.label = e.target.value; applyReps([...repsRef.current]); }
                  }}
                />
                <button className="fit" id="dupRep" title="Duplicate" onClick={duplicateSel}>⧉</button>
                <button className="fit" id="delRep" title="Remove" onClick={deleteSel}>✕</button>
              </div>
              <p style={{ margin: "6px 0 0" }}>
                <small>{selRep ? `${selRep.kind} · ${selRep.x < 50 ? "left" : "right"} side of board · ${moves} move${moves === 1 ? "" : "s"} this session` : "—"}</small>
              </p>
            </div>
            <p style={{ margin: 0 }}>
              <small>Colour palette floats above the selected rep on the board — click a swatch there to recolour instantly.</small>
            </p>
            <div>
              <label htmlFor="rotRange">Turning — <span id="rotVal">{selRep ? `${selRep.rot}°` : "0°"}</span></label>
              <input
                type="range" id="rotRange" min={-180} max={180}
                value={selRep ? (((selRep.rot + 180) % 360 + 360) % 360) - 180 : 0}
                style={{ marginTop: 6 }}
                onInput={(e) => {
                  const rr = repsRef.current.find((x) => x.id === selRef.current);
                  if (rr) { rr.rot = +e.currentTarget.value; applyReps([...repsRef.current]); }
                }}
              />
              <div className="row" style={{ marginTop: 6 }}>
                <button onClick={() => { const rr = repsRef.current.find((x) => x.id === selRef.current); if (rr) { pushHist(); rr.rot = 90; setMoves((m) => m + 1); applyReps([...repsRef.current]); toast(`${rr.label} turned right`); } }}>Turn right</button>
                <button onClick={() => { const rr = repsRef.current.find((x) => x.id === selRef.current); if (rr) { pushHist(); rr.rot = -90; setMoves((m) => m + 1); applyReps([...repsRef.current]); } }}>Turn away</button>
              </div>
            </div>
            <div>
              <label htmlFor="sizeRange">Stature / size — <span id="sizeVal">{selRep ? `${selRep.size}%` : "100%"}</span></label>
              <input
                type="range" id="sizeRange" min={55} max={150}
                value={selRep?.size ?? 100}
                style={{ marginTop: 6 }}
                onInput={(e) => {
                  const rr = repsRef.current.find((x) => x.id === selRef.current);
                  if (rr) { rr.size = +e.currentTarget.value; applyReps([...repsRef.current]); }
                }}
              />
            </div>
            <div className="persp">
              <label>Perspective preview — “See as this rep”</label>
              <p style={{ margin: "4px 0 0" }}>
                <small>{selRep ? `What ${selRep.label} can see:` : "Select a representative:"}</small>
              </p>
              <div className="pstrip">
                {perspItems.length === 0 && <small>— alone on the board —</small>}
                {perspItems.map((o) => {
                  const inCone = Math.abs(o.rel) <= 60;
                  const sz = Math.max(20, 64 - o.dist * 0.55) * (o.size / 100);
                  return (
                    <div key={o.id} className={`pfig${inCone ? "" : " off"}`}>
                      <span style={{ width: sz, height: sz, display: "block" }}>
                        <TokenSvg kind={o.kind} color={o.c} />
                      </span>
                      <span>{o.label.split(" ")[0]}</span>
                      <button className="go" onClick={() => setSel(o.id)}>{inCone ? "in view" : "edge"}</button>
                    </div>
                  );
                })}
              </div>
              <p style={{ margin: "6px 0 0" }}>
                <small>Left → centre → right of their gaze · nearer = larger. Click a figure to select them.</small>
              </p>
            </div>
            <div>
              <label htmlFor="repNotes">Observation notes (this rep)</label>
              <textarea
                id="repNotes" rows={2} style={{ marginTop: 6 }}
                value={selRep?.notes ?? ""}
                onChange={(e) => {
                  const rr = repsRef.current.find((x) => x.id === selRef.current);
                  if (rr) rr.notes = e.currentTarget.value;
                }}
              />
            </div>
            <div>
              <label htmlFor="sessNotes">Session notes (private)</label>
              <textarea id="sessNotes" rows={3} style={{ marginTop: 6 }} value={sessNotes} onChange={(e) => setSessNotes(e.currentTarget.value)} />
            </div>
            <div>
              <label>Board skin</label>
              <div className="skins" style={{ marginTop: 8 }}>
                {SKINS.map((s) => (
                  <button
                    key={s}
                    className={`skin${skin === s ? " on" : ""}`}
                    data-skin={s}
                    style={{ background: s === "linen" ? "#EFE7D8" : s === "forest" ? "#DCE3D2" : "#4A4A44" }}
                    aria-label={`${s} board`}
                    onClick={() => setSkin(s)}
                  />
                ))}
              </div>
            </div>
            <div>
              <label>Shortcuts (same keys as you may know)</label>
              <p style={{ margin: "6px 0" }}>
                <small>Ctrl+D duplicate · Ctrl+Z undo · Ctrl+G group · Ctrl+B send to back · Ctrl+E tools · Ctrl+S snapshot · <span className="kbd">←</span><span className="kbd">→</span> turn · Del remove</small>
              </p>
            </div>
            <div>
              <small>Autosaved ✓ <span id="saveState">{saveState}</span>
                <br />Preparation doesn&apos;t use plan time.</small>
            </div>
          </aside>
        </div>

        <div className="stagebar">
          <b style={{ fontSize: 13 }}>Snapshots</b>
          <div className="snaps" id="snaps">
            {shownSnaps.map((s, i) => (
              <button
                key={i}
                className="snap"
                title="Restore this snapshot"
                onClick={() => {
                  pushHist();
                  applyReps(JSON.parse(JSON.stringify(s.state)) as Rep[]);
                  setMoves((m) => m + 1);
                  toast(`Restored “${s.name}”`);
                }}
              >
                <span className="dots">
                  {s.state.map((r) => (
                    <i key={r.id} style={{ left: `${r.x}%`, top: `${r.y}%`, background: r.c }} />
                  ))}
                </span>
                <small>{s.name}</small>
              </button>
            ))}
          </div>
          <button id="btnSnap" onClick={takeSnap}>＋ Take snapshot</button>
          <small style={{ marginLeft: "auto" }}>Tip: try “See as Mother”, turn her toward Daughter, then snapshot.</small>
        </div>
      </div>

      {showGround && (
        <div className="overlay on" id="ground" role="dialog" aria-label="Grounding break">
          <div className="breath">
            <small style={{ fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--accent)" }}>Pause · grounding</small>
            <h2 className="serif" style={{ fontSize: 28, marginTop: 6 }}>Take a breath together</h2>
            <div className="bcircle">{breathWord}</div>
            <p style={{ color: "var(--muted)" }}>Session timer is paused. Return when you’re ready — the board will wait.</p>
            <div className="row">
              <button onClick={() => { setShowGround(false); setRunning(false); toast("2-min break started — timer paused"); }}>2-min break timer</button>
              <button className="primary" onClick={() => { setShowGround(false); setRunning(false); }}>Back to the board</button>
            </div>
          </div>
        </div>
      )}

      <div className={`toast${toastMsg ? " on" : ""}`} role="status">{toastMsg}</div>
    </section>
  );
}
