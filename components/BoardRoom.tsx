"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { FIELD_GROUPS, FieldSvg, fieldDef, ringSize, type FieldDef } from "@/components/FieldSvg";
import { RepGlyph, fileToDataUrl, glyphSize, isBoardSized, isGlyphKind, ringAt, strokeAt, strokeStyle, toPath } from "@/components/RepGlyph";
import { TokenSvg } from "@/components/TokenSvg";
import { Icon } from "@/components/Icon";
import "./board.css";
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
import { defaultSnapName, snapName } from "@/lib/story";


const PHASES = ["Arrive", "Clarify", "Set up", "Explore", "Resolve", "Integrate"];
const SKINS = ["linen", "forest", "slate"];
const TOKEN_DEFS: { kind: RepKind; c: string; label: string }[] = [
  { kind: "person", c: "#7FD08A", label: "Person" },
  { kind: "child", c: "#2456C8", label: "Role" },
  { kind: "neutral", c: "#1F1F1F", label: "Event" },
  { kind: "object", c: "#D93A2B", label: "Object" },
];
const INK = "#2B2620";
const DRAW_COLORS = [INK, "#FFFDF8", "#D93A2B", "#2456C8", "#1F7A3A", "#F0B400"];
const EMOJIS: { g: string; n: string }[] = [
  { g: "😀", n: "Smiley" }, { g: "😢", n: "Sad" }, { g: "😡", n: "Angry" },
  { g: "😱", n: "Afraid" }, { g: "❤️", n: "Heart" }, { g: "💔", n: "Broken heart" },
  { g: "🤲", n: "Open hands" }, { g: "🙏", n: "Prayer" }, { g: "👨", n: "Man" },
  { g: "👩", n: "Woman" }, { g: "👧", n: "Girl" }, { g: "👦", n: "Boy" },
  { g: "👵", n: "Grandmother" }, { g: "👴", n: "Grandfather" }, { g: "🐶", n: "Dog" },
  { g: "🕊️", n: "Dove" }, { g: "🌳", n: "Tree" }, { g: "🏠", n: "Home" },
];
type Menu = "tools" | "more" | "phase";
type Panel = "piece" | "notes" | "add" | "objects" | "snaps";
/** Same condition as the small-screen layout in board.css. */
const SMALL = "(max-width:700px),(max-height:500px)";
const SHORTCUTS: [string, string][] = [
  ["Ctrl+Z", "Undo"], ["Ctrl+D", "Duplicate"], ["Ctrl+G", "Group"], ["Ctrl+B", "Send to back"],
  ["Ctrl+E", "Tools"], ["Ctrl+S", "Snapshot"], ["← →", "Turn the selected piece"], ["↑ ↓", "Move it up or down"],
  ["Del", "Remove it"], ["Esc", "Close, or leave Client view"],
];
const canColour = (r: Rep) => r.kind !== "emoji" && r.kind !== "image";
type Drag =
  | {
      mode: "move";
      id: number;
      sx: number;
      sy: number;
      /** Start positions of everything that moves: the rep, plus its group mates. */
      origins: { id: number; x: number; y: number }[];
    }
  | { mode: "rot"; id: number }
  | { mode: "resize"; id: number; sx: number; sy: number; start: number }
  | { mode: "pan"; sx: number; sy: number; px: number; py: number }
  | { mode: "draw"; pts: [number, number][] };

export default function BoardRoom({ roomId }: { roomId: string }) {
  const [reps, setRepsState] = useState<Rep[]>([]);
  const [sel, setSel] = useState<number>(0);
  const [snaps, setSnaps] = useState<Snapshot[]>([]);
  const [moves, setMoves] = useState(0);
  const [blind, setBlind] = useState(false);
  const [skin, setSkin] = useState("linen");
  const [phase, setPhase] = useState(2);
  const [secs, setSecs] = useState(0);
  const [running, setRunning] = useState(false);
  const [sessNotes, setSessNotes] = useState("");
  const [zoomVal, setZoomVal] = useState(100);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [panMode, setPanMode] = useState(false);
  const [idle, setIdle] = useState(false);
  const [menu, setMenuState] = useState<Menu | null>(null);
  const [sub, setSub] = useState<"emoji" | "lines" | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [pal, setPal] = useState(false);
  const [client, setClient] = useState(false);
  const clientRef = useRef(client);
  clientRef.current = client;
  const [dialog, setDialog] = useState<"end" | "keys" | null>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState<"pen" | "brush" | null>(null);
  const toolRef = useRef<"pen" | "brush" | null>(null);
  toolRef.current = tool;
  const [drawPts, setDrawPts] = useState<[number, number][]>([]);
  const [drawColor, setDrawColor] = useState(INK);
  const [groupSel, setGroupSel] = useState<number[]>([]);
  const [picking, setPicking] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [ctx, setCtx] = useState<{ x: number; y: number } | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [dupCount, setDupCount] = useState(1);
  const [showGround, setShowGround] = useState(false);
  const [breathWord, setBreathWord] = useState("breathe in");
  const [toastMsg, setToastMsg] = useState("");
  const [saveState, setSaveState] = useState("just now");
  const [loaded, setLoaded] = useState(false);
  const [namingSnap, setNamingSnap] = useState<number | null>(null);
  const snapsRef = useRef(snaps);
  snapsRef.current = snaps;
  /** Save that is waiting for its timer; run at once when leaving the board. */
  const pendingSave = useRef<(() => void) | null>(null);
  const [info, setInfo] = useState({ title: "", client: "", intention: "" });

  const serverStartedRef = useRef(false);
  const repsRef = useRef(reps);
  const selRef = useRef(sel);
  const seqRef = useRef(100);
  const histRef = useRef<string[]>([]);
  const futureRef = useRef<string[]>([]);
  const dragRef = useRef<Drag | null>(null);
  /** The board as it was when a finger or the mouse went down: one undo step, only if it changes. */
  const beforeRef = useRef<string | null>(null);
  /** Fingers on the board, and the two-finger gesture they started. */
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; mx: number; my: number; x: number; y: number; z: number } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** A menu opened by a long press sits under the finger: ignore it until the finger has lifted. */
  const menuLockedUntil = useRef(0);
  const lastTapRef = useRef({ id: 0, t: 0 });
  const boardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editDoneRef = useRef(false);

  selRef.current = sel;

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 2400);
  }, []);

  const applyReps = useCallback((next: Rep[]) => {
    // Ids must stay unique across reloads (the counter restarts, saved ids do not).
    for (const r of next) seqRef.current = Math.max(seqRef.current, r.id);
    const seen = new Set<number>();
    for (const r of next) {
      if (seen.has(r.id)) r.id = ++seqRef.current;
      seen.add(r.id);
    }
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
    // Cloud rooms: no autosave until the server copy has arrived, so a slow
    // connection can never save an empty or older board over it.
    setLoaded(!isCloudRoomId(roomId));
    const idx = listRooms().find((r) => r.id === roomId);
    setInfo({ title: idx?.title ?? "", client: idx?.client ?? "", intention: idx?.intention ?? "" });
    let cancelled = false;
    loadRoomFromCloud(roomId).then((cloud) => {
      if (cancelled) return;
      if (!cloud) {
        // Offline or signed out: carry on from this browser's copy if there is one.
        if (saved) setLoaded(true);
        else if (isCloudRoomId(roomId)) {
          setSaveState("not saving");
          toast("Couldn't load this room. Check your connection and sign-in, then reload.");
        }
        return;
      }
      setLoaded(true);
      setInfo({ title: cloud.title ?? "", client: cloud.client ?? "", intention: cloud.intention ?? "" });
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
    pendingSave.current = () => saveRoom(roomId, { reps, snaps, moves, sessNotes, skin });
    const t = setTimeout(() => {
      pendingSave.current = null;
      const ok = saveRoom(roomId, { reps, snaps, moves, sessNotes, skin });
      setSaveState(ok ? "just now" : "browser storage full");
      if (!ok && !isCloudRoomId(roomId)) toast("Not saved: browser storage is full. Remove a picture or two.");
    }, 600);
    return () => clearTimeout(t);
  }, [loaded, roomId, reps, snaps, moves, sessNotes, skin, toast]);

  useEffect(() => {
    const flush = () => {
      pendingSave.current?.();
      pendingSave.current = null;
    };
    window.addEventListener("pagehide", flush); // reload or closed tab
    return () => {
      window.removeEventListener("pagehide", flush);
      flush(); // moving to another page of the app
    };
  }, [roomId]);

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
    if (!prev.some((r) => r.id === selRef.current)) setSel(0);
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
    const n: Rep = { ...r, id: ++seqRef.current, x: Math.min(94, r.x + 7), y: Math.min(92, r.y + 6), label: r.kind === "text" || !r.label ? r.label : r.label + " II" };
    delete n.gid; // a copy starts outside the group
    applyReps([...repsRef.current, n]);
    setSel(n.id);
    setMoves((m) => m + 1);
    toast(n.label ? `Duplicated as ${n.label}` : "Duplicated");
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
    setPanel((p) => (p === "piece" ? null : p));
    setMoves((m) => m + 1);
    toast("Removed. Undo brings it back.");
  }, [applyReps, pushHist, toast]);

  const takeSnap = useCallback(() => {
    const i = snapsRef.current.length;
    setSnaps([...snapsRef.current, { name: defaultSnapName(i), state: JSON.parse(JSON.stringify(repsRef.current)) as Rep[] }]);
    // Small screens have no strip to type in; names are under More, Snapshots.
    const small = window.matchMedia(SMALL).matches;
    if (!small && !clientRef.current) setNamingSnap(i);
    toast(small || clientRef.current ? "Snapshot saved" : "Snapshot saved. Type a name for it.");
  }, [toast]);

  const setMenu = useCallback((m: Menu | null) => {
    setMenuState(m);
    setSub(null);
  }, []);

  // A press anywhere else closes the open menu.
  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.(".b-menu, [aria-haspopup]")) setMenu(null);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [menu, setMenu]);

  useEffect(() => setPal(false), [sel]);

  /* ---------- put the small toolbar where it covers the fewest pieces ---------- */
  useLayoutEffect(() => {
    const el = floatRef.current;
    const stage = stageRef.current;
    const fig = stage?.querySelector(".rep.sel .fig");
    if (!el || !stage || !fig) return;
    const st = stage.getBoundingClientRect();
    const f = fig.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const cx = f.left + f.width / 2 - st.left;
    const cy = f.top + f.height / 2 - st.top;
    const top = f.top - st.top;
    const bottom = f.bottom - st.top;
    const spots = [16, 52, 90].flatMap((g) => [
      [cx - w / 2, top - g - h], [cx - w / 2, bottom + g],
      [f.right - st.left + g, cy - h / 2], [f.left - st.left - g - w, cy - h / 2],
    ]);
    const blocks = [...stage.querySelectorAll(".rep .fig, .rep .lbl, .rep-top .rot i, .b-zoom")].map((b) => {
      const q = b.getBoundingClientRect();
      return { l: q.left - st.left - 6, r: q.right - st.left + 6, t: q.top - st.top - 6, b: q.bottom - st.top + 6 };
    });
    let best = { cost: Infinity, x: 0, y: 0 };
    spots.forEach(([sx, sy], i) => {
      const x = Math.max(8, Math.min(st.width - w - 8, sx));
      const y = Math.max(8, Math.min(st.height - h - 8, sy));
      let cost = i * 2 + Math.abs(x - sx) + Math.abs(y - sy);
      for (const b of blocks) {
        const iw = Math.min(x + w, b.r) - Math.max(x, b.l);
        const ih = Math.min(y + h, b.b) - Math.max(y, b.t);
        if (iw > 0 && ih > 0) cost += 60 + iw * ih;
      }
      if (cost < best.cost) best = { cost, x, y };
    });
    el.style.left = `${best.x}px`;
    el.style.top = `${best.y}px`;
  });

  /** Move and zoom the board, always leaving a good part of it on screen. */
  const setView = (x: number, y: number, zoom: number) => {
    const z = Math.max(40, Math.min(300, zoom));
    const b = boardRef.current;
    const lim = (size: number) => (size * (z / 100 + 1)) / 2 - 0.4 * size * Math.min(1, z / 100);
    const keep = (v: number, size: number) => Math.max(-lim(size), Math.min(lim(size), v));
    setPanX(b ? keep(x, b.offsetWidth) : x);
    setPanY(b ? keep(y, b.offsetHeight) : y);
    setZoomVal(z);
  };
  const setZoom = (v: number) => {
    const z = Math.max(40, Math.min(300, Math.round(v)));
    setView((panX * z) / zoomVal, (panY * z) / zoomVal, z); // keep the middle of the screen in place
  };
  const moved = panX !== 0 || panY !== 0 || zoomVal !== 100;

  // Tell the browser that swipes here are not page scrolls. Without this, phones ignore
  // the first tap after a drag or a drawing (for example on Done).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const stop = (e: TouchEvent) => {
      if (!(e.target as Element).closest?.(".b-menu")) e.preventDefault();
    };
    stage.addEventListener("touchmove", stop, { passive: false });
    return () => stage.removeEventListener("touchmove", stop);
  }, []);

  /* ---------- Group / Ungroup (Ctrl+click multi-select, then Group) ---------- */
  const groupAction = useCallback(() => {
    const ids = new Set(groupSel);
    if (selRef.current) ids.add(selRef.current);
    const picked = repsRef.current.filter((r) => ids.has(r.id));
    // Picking one member of an existing group brings the whole group along.
    const gids = new Set(picked.map((r) => r.gid).filter(Boolean));
    const members = repsRef.current.filter((r) => ids.has(r.id) || (r.gid && gids.has(r.gid)));
    if (picked.length < 2) {
      setTool(null);
      setPicking(true);
      setGroupSel(picked.map((r) => r.id));
      return;
    }
    pushHist();
    const gid = `g${Date.now().toString(36)}`;
    members.forEach((m) => (m.gid = gid));
    applyReps([...repsRef.current]);
    setGroupSel([]);
    setPicking(false);
    toast(`Grouped ${members.length} items — drag one to move them all`);
  }, [groupSel, pushHist, applyReps, toast]);

  const ungroupAction = useCallback(() => {
    const r = repsRef.current.find((x) => x.id === selRef.current);
    if (!r?.gid) {
      toast("Select something in a group first, then Ungroup");
      return;
    }
    pushHist();
    repsRef.current.forEach((x) => {
      if (x.gid === r.gid) delete x.gid;
    });
    applyReps([...repsRef.current]);
    toast("Group dissolved");
  }, [pushHist, applyReps, toast]);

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
        if (k === "e") { e.preventDefault(); if (!clientRef.current) setMenuState((m) => (m === "tools" ? null : "tools")); return; }
        if (k === "g") { e.preventDefault(); groupAction(); return; }
      }
      if (e.key === "Escape") {
        setTool(null); setPicking(false); setGroupSel([]); setCtx(null); setMenu(null); setPal(false); setDialog(null);
        setClient(false);
        return;
      }
      const r = repsRef.current.find((x) => x.id === selRef.current);
      if (!r) return;
      let handled = true;
      if (e.key === "ArrowLeft") r.rot -= 5;
      else if (e.key === "ArrowRight") r.rot += 5;
      else if (e.key === "ArrowUp") r.y = Math.max(6, r.y - 1.2);
      else if (e.key === "ArrowDown") r.y = Math.min(Math.max(90, r.y), r.y + 1.2);
      else if (e.key === "Delete" || e.key === "Backspace") { deleteSel(); return; }
      else handled = false;
      if (handled) {
        e.preventDefault();
        applyReps([...repsRef.current]);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [applyReps, deleteSel, duplicateSel, groupAction, sendBack, setMenu, takeSnap, undo]);

  /* ---------- board pointer handling: drag / rotate / resize / pan ---------- */
  const boardPoint = (e: React.PointerEvent, board: HTMLElement): [number, number] => {
    const b = board.getBoundingClientRect();
    const pc = (v: number) => Math.round(Math.max(0, Math.min(100, v)) * 100) / 100;
    return [pc(((e.clientX - b.left) / b.width) * 100), pc(((e.clientY - b.top) / b.height) * 100)];
  };

  /** Id of the rep under the pointer (0 = empty board). */
  const repIdAt = (e: React.MouseEvent, board: HTMLElement): number => {
    const el = (e.target as Element).closest?.(".rep, .rep-top") as HTMLElement | null;
    if (el) return +(el.dataset.id ?? 0);
    const b = board.getBoundingClientRect();
    const at = [repsRef.current, e.clientX - b.left, e.clientY - b.top, b.width, b.height] as const;
    return (strokeAt(...at) ?? ringAt(...at))?.id ?? 0;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const board = boardRef.current;
    if (!board) return;
    // Palette / context menu live inside the board: never deselect from them.
    if ((e.target as Element).closest?.(".b-pop, .b-mode, .b-zoom, .b-fit")) return;
    if ((e.target as Element).closest?.(".lbl-edit")) return;
    setCtx(null);
    // The board keeps focus where it was; finish naming so keys act on the board again.
    if (document.activeElement?.closest(".b-snaps, .b-side")) (document.activeElement as HTMLElement).blur();
    if (toolRef.current) {
      const pt = boardPoint(e, board);
      dragRef.current = { mode: "draw", pts: [pt] };
      setDrawPts([pt]);
      board.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    const id = repIdAt(e, board);
    const multi = picking || e.ctrlKey || e.metaKey;
    if (id && multi) {
      const cur = groupSel.length ? groupSel : sel && sel !== id ? [sel] : [];
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      setGroupSel(next);
      setSel(next[next.length - 1] ?? 0);
      e.preventDefault();
      return;
    }
    if (!picking) setGroupSel([]);
    if (!id) {
      // By touch, a finger on empty board always moves it, like a map. A tap still deselects.
      if (panMode || (e.pointerType === "touch" && !picking)) {
        dragRef.current = { mode: "pan", sx: e.clientX, sy: e.clientY, px: panX, py: panY };
        board.setPointerCapture(e.pointerId);
        e.preventDefault();
      } else {
        // Tap/click on empty board: drop selection (palette hides with selRep).
        setSel(0);
        setPanel((p) => (p === "notes" || (p === "objects" && !window.matchMedia(SMALL).matches) ? p : null));
      }
      return;
    }
    setSel(id);
    const r = repsRef.current.find((x) => x.id === id);
    if (!r) return;
    beforeRef.current = JSON.stringify(repsRef.current);
    if ((e.target as Element).closest?.("[data-rsz]")) {
      dragRef.current = { mode: "resize", id, sx: e.clientX, sy: e.clientY, start: r.size };
    } else if ((e.target as Element).closest?.("[data-rot]")) {
      dragRef.current = { mode: "rot", id };
    } else {
      dragRef.current = {
        mode: "move", id, sx: e.clientX, sy: e.clientY,
        origins: repsRef.current
          .filter((x) => x.id === id || (r.gid && x.gid === r.gid))
          .map((x) => ({ id: x.id, x: x.x, y: x.y })),
      };
      if (e.pointerType === "touch") {
        const { clientX, clientY } = e;
        endHold();
        holdTimer.current = setTimeout(() => {
          cancelDrag();
          menuLockedUntil.current = Infinity;
          openCtx(clientX, clientY);
        }, 550);
      }
    }
    board.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const endHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };

  /** Drop the gesture in progress and put everything back as it was. */
  const cancelDrag = () => {
    endHold();
    const mode = dragRef.current?.mode;
    dragRef.current = null;
    if (beforeRef.current && mode && mode !== "pan" && mode !== "draw") applyReps(JSON.parse(beforeRef.current) as Rep[]);
    beforeRef.current = null;
    setDrawPts([]);
  };

  /* ---------- two fingers: zoom and move the board ---------- */
  const two = () => {
    const [a, b] = [...fingers.current.values()];
    const st = stageRef.current!.getBoundingClientRect();
    return {
      d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)),
      mx: (a.x + b.x) / 2 - st.left - st.width / 2,
      my: (a.y + b.y) / 2 - st.top - st.height / 2,
    };
  };
  const onTouchDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "touch" || (e.target as Element).closest?.(".b-menu, .b-pal, .b-mode, .b-zoom, .lbl-edit")) return;
    if (e.isPrimary) fingers.current.clear(); // a finger whose lift was missed
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size < 2) return;
    e.stopPropagation();
    if (fingers.current.size > 2) return;
    cancelDrag();
    pinch.current = { ...two(), x: panX, y: panY, z: zoomVal };
  };
  const onTouchMove = (e: React.PointerEvent) => {
    if (!fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = pinch.current;
    if (!s) return;
    e.stopPropagation();
    if (fingers.current.size < 2) return;
    const n = two();
    const z = Math.max(40, Math.min(300, (s.z * n.d) / s.d));
    // The point between the fingers stays between the fingers.
    setView(n.mx - ((s.mx - s.x) * z) / s.z, n.my - ((s.my - s.y) * z) / s.z, z);
  };
  const onTouchEnd = (e: React.PointerEvent) => {
    fingers.current.delete(e.pointerId);
    if (menuLockedUntil.current === Infinity) menuLockedUntil.current = Date.now() + 350;
    if (!pinch.current) return;
    e.stopPropagation();
    if (!fingers.current.size) pinch.current = null;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const board = boardRef.current;
    if (!drag || !board) return;
    if (drag.mode === "pan") {
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) >= 6) setView(drag.px + (e.clientX - drag.sx), drag.py + (e.clientY - drag.sy), zoomVal);
      return;
    }
    if (drag.mode === "draw") {
      const pt = boardPoint(e, board);
      const last = drag.pts[drag.pts.length - 1];
      if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 0.35) return;
      drag.pts.push(pt);
      setDrawPts([...drag.pts]);
      return;
    }
    const r = repsRef.current.find((x) => x.id === drag.id);
    if (!r) return;
    if (holdTimer.current && drag.mode === "move") {
      // A resting finger trembles a little; that is still a long press or a tap.
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      endHold();
    }
    const b = board.getBoundingClientRect();
    if (drag.mode === "move") {
      // Clamp the shared offset, not each rep, so a group keeps its shape at the edges.
      const o = drag.origins;
      const clamp = (d: number, vals: number[], lo: number, hi: number) =>
        Math.max(Math.min(0, Math.max(...vals.map((v) => lo - v))), Math.min(Math.max(0, Math.min(...vals.map((v) => hi - v))), d));
      const dx = clamp(((e.clientX - drag.sx) / b.width) * 100, o.map((q) => q.x), 4, 96);
      const dy = clamp(((e.clientY - drag.sy) / b.height) * 100, o.map((q) => q.y), 8, 90);
      for (const q of o) {
        const m = repsRef.current.find((x) => x.id === q.id);
        if (m) { m.x = q.x + dx; m.y = q.y + dy; }
      }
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
    endHold();
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.mode === "pan") {
      // A tap (not a pan drag) on empty board also deselects.
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) {
        setSel(0);
        setPanel((p) => (p === "notes" || (p === "objects" && !window.matchMedia(SMALL).matches) ? p : null));
      }
      dragRef.current = null;
      return;
    }
    if (drag.mode === "draw") {
      dragRef.current = null;
      setDrawPts([]);
      if (drag.pts.length > 1 && toolRef.current) addStroke(drag.pts, toolRef.current);
      return;
    }
    const small = drag.mode === "move" && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6;
    const id = drag.id;
    const now = Date.now();
    const isDbl = small && lastTapRef.current.id === id && now - lastTapRef.current.t < 400;
    lastTapRef.current = small ? { id, t: now } : { id: 0, t: 0 };
    if (beforeRef.current && beforeRef.current !== JSON.stringify(repsRef.current)) {
      histRef.current.push(beforeRef.current);
      if (histRef.current.length > 60) histRef.current.shift();
      futureRef.current = [];
      setMoves((m) => m + 1);
    }
    beforeRef.current = null;
    dragRef.current = null;
    setDrawPts([]); // re-render, so the toolbar comes back
    if (isDbl) openLabelEditor(id);
  };

  const onPointerCancel = () => cancelDrag();

  const onContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest?.(".b-pop") || !boardRef.current) return;
    const id = repIdAt(e, boardRef.current);
    if (!id) return;
    e.preventDefault();
    if (e.ctrlKey) return; // Mac Ctrl+click is multi-select here
    setSel(id);
    if (fingers.current.size) menuLockedUntil.current = Infinity; // Android long press
    openCtx(e.clientX, e.clientY);
  };

  const openCtx = (clientX: number, clientY: number) => {
    if (clientRef.current) return;
    const b = stageRef.current?.getBoundingClientRect();
    if (!b) return;
    setCtx({
      x: Math.max(4, Math.min(clientX - b.left, b.width - 252)),
      y: Math.max(4, Math.min(clientY - b.top, b.height - 260)),
    });
  };

  /* ---------- Rep Box ---------- */
  const addReps = (kind: RepKind, color: string, x: number, y: number, count: number) => {
    pushHist();
    const names: Record<RepKind, string> = { person: "Person", child: "Role", neutral: "Event", object: "Object", line: "Line", arrow: "Arrow", text: "Text", emoji: "Emoji", image: "Image", stroke: "", field: "Object" };
    let last: Rep | null = null;
    const list = [...repsRef.current];
    for (let i = 0; i < count; i++) {
      const n: Rep = {
        id: ++seqRef.current, label: `${names[kind]} ${list.length + 1}`, kind, c: color,
        x: Math.min(94, x + i * 4), y: Math.min(92, y + i * 3), rot: 0,
        size: 100, notes: "",
      };
      list.push(n);
      last = n;
    }
    applyReps(list);
    if (last) setSel(last.id);
    setMoves((m) => m + 1);
    toast(`${count > 1 ? count + " pieces" : last?.label} added — drag to place`);
  };

  /** Board size once the open panel closes: the panel only borrows its space for a moment. */
  const fullBoard = () => {
    const b = boardRef.current;
    const side = document.querySelector<HTMLElement>(".b-side");
    const below = !!side && side.offsetWidth >= window.innerWidth;
    return {
      W: (b?.offsetWidth || 800) + (side && !below ? side.offsetWidth : 0),
      H: (b?.offsetHeight || 600) + (side && below ? side.offsetHeight : 0),
    };
  };

  /** The emptiest place on the part of the board now on screen, so nothing lands on a piece. */
  const freeSpot = () => {
    const b = boardRef.current?.getBoundingClientRect();
    const s = stageRef.current?.getBoundingClientRect();
    if (!b || !s) return { x: 50, y: 50 };
    const part = (lo: number, hi: number, from: number, size: number) => [
      Math.max(12, ((lo - from) / size) * 100), Math.min(88, ((hi - from) / size) * 100),
    ];
    const [x0, x1] = part(s.left, s.right, b.left, b.width);
    const [y0, y1] = part(s.top, s.bottom, b.top, b.height);
    const full = fullBoard();
    const px = (full.W * zoomVal) / 10000; // px per 1% of the board
    const py = (full.H * zoomVal) / 10000;
    let best = { x: 50, y: 50, room: -Infinity };
    for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) {
      const x = x0 + ((x1 - x0) * i) / 8;
      const y = y0 + ((y1 - y0) * j) / 8;
      const gap = Math.min(400, ...repsRef.current.filter((r) => !ringSize(r)).map((r) => Math.hypot((r.x - x) * px, (r.y - y) * py)));
      const middle = Math.hypot(i - 4, j - 4) * 14; // near the middle when there is room
      if (gap - middle > best.room) best = { x, y, room: gap - middle };
    }
    return { x: best.x, y: best.y };
  };

  /** Add a field object: where it was dropped, or in a free spot. */
  const addField = (d: FieldDef, at?: { x: number; y: number }) => {
    pushHist();
    let list = [...repsRef.current];
    let last = 0;
    for (let i = 0; i < dupCount; i++) {
      const same = list.filter((r) => r.kind === "field" && fieldDef(r.glyph).id === d.id).length;
      const ring = d.id === "circle";
      const { W, H } = fullBoard();
      const across = Math.min(d.w, 0.6 * Math.min(W, H));
      const spot = at ?? (ring ? { x: 50, y: 50 } : freeSpot());
      const n: Rep = {
        id: ++seqRef.current, kind: "field", label: same ? `${d.label} ${same + 1}` : d.label, c: d.c,
        x: Math.min(94, spot.x + (at || ring ? i * 4 : 0)), y: Math.min(92, spot.y + (at || ring ? i * 3 : 0)),
        rot: 0, size: 100, notes: "",
        glyph: ring ? `circle:${((across / W) * 100).toFixed(2)}:${((across / H) * 100).toFixed(2)}` : d.id,
      };
      list = ring ? [n, ...list] : [...list, n]; // the circle lies under everyone
      applyReps(list);
      last = n.id;
    }
    setSel(last);
    setMoves((m) => m + 1);
    toast(`${dupCount > 1 ? `${dupCount} × ${d.label}` : d.label} added — drag to place`);
  };

  /** Add one Tools-menu item in a free spot and return it. */
  const addItem = (part: Pick<Rep, "kind" | "label"> & Partial<Rep>) => {
    pushHist();
    const n: Rep = {
      id: ++seqRef.current, c: skin === "slate" ? "#FFFDF8" : INK,
      ...freeSpot(), rot: 0, size: 100, notes: "", ...part,
    };
    applyReps([...repsRef.current, n]);
    setMoves((m) => m + 1);
    return n;
  };

  const addStroke = (pts: [number, number][], t: "pen" | "brush") => {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x = (Math.min(...xs) + Math.max(...xs)) / 2;
    const y = (Math.min(...ys) + Math.max(...ys)) / 2;
    const p = pts.map((q) => [+(q[0] - x).toFixed(2), +(q[1] - y).toFixed(2)]);
    // Not selected: the colour palette would cover the board between strokes.
    addItem({ kind: "stroke", label: "", c: drawColor, x, y, glyph: JSON.stringify({ t, p }) });
  };

  const onPickImage = async (file?: File) => {
    if (!file) return;
    try {
      const glyph = await fileToDataUrl(file);
      setSel(addItem({ kind: "image", label: "Image", glyph }).id);
      toast("Picture added — drag to place");
    } catch {
      toast("That file couldn't be opened as a picture");
    }
  };

  const onBoardDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      const d = JSON.parse(e.dataTransfer.getData("text/plain")) as { kind: RepKind; c: string; field?: string };
      const b = boardRef.current?.getBoundingClientRect();
      if (!b) return;
      const x = Math.max(4, Math.min(94, ((e.clientX - b.left) / b.width) * 100));
      const y = Math.max(6, Math.min(92, ((e.clientY - b.top) / b.height) * 100));
      if (d.field) addField(fieldDef(d.field), { x, y });
      else addReps(d.kind, d.c, x, y, dupCount);
    } catch { /* foreign drag */ }
  };

  /* ---------- perspective preview (pure geometry over rep positions) ---------- */
  const perspItems = (() => {
    const me = selRep;
    if (!me) return [];
    return reps
      .filter((o) => o.id !== me.id && o.kind !== "text" && !isBoardSized(o))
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
      .slice(0, 7)
      .sort((a, b) => a.rel - b.rel); // left to right, as they see it
  })();

  const clock = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;

  const toolAction = (t: string) => {
    setMenu(null);
    setPanel((p) => (p === "add" ? null : p));
    setPicking(false);
    setTool(null);
    setToastMsg(""); // never leave an old message over the drawing or group bar
    if (t === "background") {
      const idx = SKINS.indexOf(skin);
      const nx = SKINS[(idx + 1) % SKINS.length];
      setSkin(nx);
      toast("Board background changed");
    } else if (t === "group") groupAction();
    else if (t === "ungroup") ungroupAction();
    else if (t === "hand") {
      setPanMode(!panMode);
      toast(panMode ? "Board stays put" : "Drag an empty part of the board to move it");
    } else if (t === "text") {
      const n = addItem({ kind: "text", label: "Text" });
      setSel(n.id);
      openLabelEditor(n.id);
    } else if (t === "arrow") {
      setSel(addItem({ kind: "arrow", label: "Arrow" }).id);
      toast("Arrow added — drag to place it, or its round handle to turn");
    } else if (t === "line") {
      const at = freeSpot();
      addReps("line", skin === "slate" ? "#FFFDF8" : INK, at.x, at.y, 1);
    } else if (t === "image") fileRef.current?.click();
    else if (t === "pen" || t === "brush") {
      setSel(0);
      setGroupSel([]);
      setPanMode(false);
      setDrawColor(skin === "slate" && drawColor === INK ? "#FFFDF8" : drawColor);
      setTool(t);
    }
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

  const edit = (change: (r: Rep) => void) => {
    const rr = repsRef.current.find((x) => x.id === selRef.current);
    if (!rr) return;
    change(rr);
    applyReps([...repsRef.current]);
  };
  const act = (f: () => void) => () => { setMenu(null); f(); };

  const toggleSession = async () => {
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
      if (res.startedAt) setSecs(Math.max(0, Math.floor((Date.now() - new Date(res.startedAt).getTime()) / 1000)));
    }
    setRunning(true);
    toast("Session live — plan time now counting");
  };

  const enterClient = () => {
    setClient(true);
    setSel(0);
    setGroupSel([]);
    setPicking(false);
    setTool(null);
    setPanel(null);
    setPal(false);
    setCtx(null);
    setNamingSnap(null);
    setToastMsg("");
  };

  const title = info.title || "Practice board";
  const subtitle = [info.client && `Client: ${info.client}`, PHASES[phase]].filter(Boolean).join(" · ");
  const started = running || secs > 0;
  const saveProblem = saveState !== "just now";

  /** Where the turn handle sits: just outside the figure, on the side it faces. */
  const handleAt = (r: Rep) => {
    const a = ((r.rot - 90) * Math.PI) / 180;
    const k = r.size / 200;
    const half =
      isBoardSized(r) ? `${((boardRef.current?.clientHeight ?? 0) * parseFloat(String(glyphSize(r).height))) / 200}px`
        : r.kind === "arrow" || r.kind === "line" ? "12px"
          : r.kind === "text" ? `${26 * k}px`
            : r.kind === "image" ? `${120 * k}px`
              : r.kind === "emoji" ? `${52 * k}px`
              : r.kind === "field" ? `${fieldDef(r.glyph).h * k}px`
                : `var(--piece) * ${k}`;
    // Facing down: go past the name so the two never overlap.
    const gap = Math.sin(a) > 0.55 && r.label && r.kind !== "text" ? 54 : 26;
    const at = (v: number) => `calc(50% + ${v.toFixed(4)} * (${half} + ${gap}px))`;
    return { left: at(Math.cos(a)), top: at(Math.sin(a)) };
  };

  /** The drawn part of a piece, without its name. */
  const figure = (r: Rep) =>
    isGlyphKind(r) ? (
    !(r.kind === "text" && editingId === r.id) && (
      <span
        className="fig"
        style={{
          ...(isBoardSized(r) ? { width: "100%", height: "100%" } : glyphSize(r)),
          borderRadius: ringSize(r) ? "50%" : 6, transform: `rotate(${r.rot}deg)`,
        }}
      >
        <RepGlyph r={r} />
      </span>
    )
  ) : r.kind === "line" ? (
    <span
      className="fig"
      style={{ width: `${1.7 * r.size}px`, height: 6, borderRadius: 999, background: r.c, transform: `rotate(${r.rot}deg)` }}
    />
  ) : (
    <span
      className="fig token"
      style={{ width: `calc(var(--piece) * ${r.size / 100})`, height: `calc(var(--piece) * ${r.size / 100})`, transform: `rotate(${r.rot}deg)` }}
    >
      <TokenSvg kind={r.kind} color={r.c} />
    </span>
  );

  const zoomControls = (
    <>
      <button onClick={() => setZoom(zoomVal - 10)} aria-label="Zoom out"><Icon n="minus" /></button>
      <span id="zoomLabel">{Math.round(zoomVal)}%</span>
      <button onClick={() => setZoom(zoomVal + 10)} aria-label="Zoom in"><Icon n="plus" /></button>
      <button onClick={() => setView(0, 0, 100)} title="Fit board" aria-label="Fit board"><Icon n="fit" /></button>
    </>
  );

  const pieceButtons = TOKEN_DEFS.map((t) => (
    <button
      key={t.kind}
      data-add={t.kind}
      data-c={t.c}
      title={`Add ${t.label.toLowerCase()}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", JSON.stringify({ kind: t.kind, c: t.c }));
        e.dataTransfer.effectAllowed = "copy";
      }}
      onClick={() => {
        const at = freeSpot();
        addReps(t.kind, t.c, at.x, at.y, dupCount);
        if (panel === "add") setPanel(null);
      }}
    >
      <span className="piece"><TokenSvg kind={t.kind} color={t.c} /></span>
      {t.label}
    </button>
  ));

  const snapList = snaps.length === 0 ? (
    <p className="b-empty">No snapshots yet. Take one to keep a moment. Your client sees their names on the summary.</p>
  ) : (
    snaps.map((s, i) => (
      <div key={i} className="b-snap">
        <button
          className="b-thumb"
          title="Restore this snapshot"
          aria-label={`Restore ${snapName(s, i)}`}
          onClick={() => {
            pushHist();
            applyReps(JSON.parse(JSON.stringify(s.state)) as Rep[]);
            setSel(0);
            setMoves((m) => m + 1);
            toast(`Restored “${snapName(s, i)}”. Undo goes back.`);
          }}
        >
          {s.state.map((r) => (
            <i key={r.id} style={{ left: `${r.x}%`, top: `${r.y}%`, background: r.c }} />
          ))}
        </button>
        {namingSnap === i ? (
          <input
            className="snapname"
            autoFocus
            maxLength={40}
            aria-label="Snapshot name"
            placeholder={defaultSnapName(i)}
            defaultValue={snapName(s, i)}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const name = e.currentTarget.value;
              setSnaps((prev) => prev.map((p, n) => (n === i ? { ...p, name, named: true } : p)));
            }}
            onBlur={() => setNamingSnap((n) => (n === i ? null : n))}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.currentTarget.blur(); }
            }}
          />
        ) : (
          <button className="snapname" title={`${snapName(s, i)} (tap to rename)`} aria-label={`Rename ${snapName(s, i)}`} onClick={() => setNamingSnap(i)}>
            <span>{snapName(s, i)}</span>
          </button>
        )}
      </div>
    ))
  );

  const emojiGrid = (
    <div className="emoji-grid" role="group" aria-label="Choose an emoji">
      {EMOJIS.map((m) => (
        <button key={m.n} title={m.n} aria-label={m.n} onClick={act(() => {
            setPanel((p) => (p === "add" ? null : p));
          setSel(addItem({ kind: "emoji", label: m.n, glyph: m.g }).id);
          toast(`${m.n} added — drag to place`);
        })}>{m.g}</button>
      ))}
    </div>
  );

  const menuButton = (m: Menu) => ({
    "aria-haspopup": "true" as const,
    "aria-expanded": menu === m,
    onClick: () => setMenu(menu === m ? null : m),
  });

  return (
    <section className={`room${client ? " client" : ""}${panel && !client ? " open" : ""}${idle ? " idle" : ""}`}>
      {!client && (
        <header className="b-bar">
          <Link href="/dashboard" className="b-btn" aria-label="Your rooms" title="Your rooms"><Icon n="back" /></Link>
          <div className="b-title">
            <h1 title={title}>{title}</h1>
            {saveProblem ? <span className="bad" id="saveState">Problem: {saveState}</span> : <span>{subtitle}</span>}
          </div>
          <button className="big" id="btnPhases" aria-label="Phase" title="Session phase" {...menuButton("phase")}><Icon n="flag" /><span className="w">Phase</span></button>
          <span className="gap" />
          <button className="big" id="undo" onClick={undo} aria-label="Undo" title="Undo (Ctrl+Z)"><Icon n="undo" /></button>
          <button className="big" id="redo" onClick={redo} aria-label="Redo" title="Redo"><Icon n="redo" /></button>
          <button className="big" id="btnSnap" onClick={takeSnap} aria-label="Take snapshot" title="Take a snapshot (Ctrl+S)"><Icon n="camera" /><span className="w">Snapshot</span></button>
          <button className={`big${panel === "notes" ? " on" : ""}`} id="btnNotes" aria-pressed={panel === "notes"} aria-label="Private notes" title="Private notes" onClick={() => setPanel(panel === "notes" ? null : "notes")}><Icon n="note" /><span className="w">Notes</span></button>
          <span className="gap" />
          <button
            id="btnSession"
            className={running ? "line live" : started ? "line" : "primary"}
            aria-label={running ? "Pause timer" : started ? "Resume session" : "Start session"}
            title={started ? undefined : "Preparation doesn't use plan time"}
            onClick={toggleSession}
          >
            <Icon n={running ? "pause" : "play"} />
            {started ? <span id="timer">{clock}</span> : <span>Start<span className="t"> session</span></span>}
          </button>
          <button className="line big" id="btnClient" onClick={enterClient} title="Show only the board, for screen sharing"><Icon n="eye" /><span className="t">Client view</span></button>
          <button className={`big ${started ? "primary" : "line"}`} id="btnEnd" onClick={() => setDialog("end")}>End session</button>
          <button className="big" id="btnMore" aria-label="More" title="More" {...menuButton("more")}><Icon n="more" /></button>
        </header>
      )}

      {!client && (
        <nav className="b-rail" aria-label="Add a piece">
          {pieceButtons}
          <button id="btnObjects" className={panel === "objects" ? "on" : ""} aria-pressed={panel === "objects"} title="People, nature, bonds and home" onClick={() => setPanel(panel === "objects" ? null : "objects")}><Icon n="things" />Objects</button>
          <hr />
          <button id="btnTools" title="Tools (Ctrl+E)" {...menuButton("tools")}><Icon n="tools" />Tools</button>
        </nav>
      )}

      <main
        className={`b-stage ${skin}`}
        ref={stageRef}
        onPointerDownCapture={onTouchDown}
        onPointerMoveCapture={onTouchMove}
        onPointerUpCapture={onTouchEnd}
        onPointerCancelCapture={onTouchEnd}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <input
          ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden aria-label="Choose a picture"
          onChange={(e) => { void onPickImage(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }}
        />
        {tool && (
          <div className="b-mode" role="toolbar" aria-label="Drawing">
            {(["pen", "brush"] as const).map((t) => (
              <button key={t} data-draw={t} className={tool === t ? "on" : ""} aria-pressed={tool === t} onClick={() => setTool(t)}>{t === "pen" ? "Pen" : "Brush"}</button>
            ))}
            {DRAW_COLORS.map((c) => (
              <button key={c} className="b-sw" aria-pressed={drawColor === c} aria-label={`Draw in ${c}`} onClick={() => setDrawColor(c)}><i style={{ background: c }} /></button>
            ))}
            <button className="primary" onClick={() => setTool(null)}>Done</button>
          </div>
        )}
        {picking && (
          <div className="b-mode" role="toolbar" aria-label="Group">
            <span>Tap the pieces to group</span>
            <button className="primary" disabled={groupSel.length < 2} onClick={groupAction}>Group {groupSel.length || ""}</button>
            <button onClick={() => { setPicking(false); setGroupSel([]); }}>Cancel</button>
          </div>
        )}

        <div
          className={`b-board ${skin}${blind ? " blind" : ""}${panMode ? " panning" : ""}${tool ? " drawing" : ""}`}
          id="board"
          ref={boardRef}
          style={{ transform: `translate(${panX}px,${panY}px) scale(${zoomVal / 100})` }}
          aria-label="Constellation board. Drag pieces to move them."
          onContextMenu={onContextMenu}
          onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }}
          onDrop={onBoardDrop}
        >
          {reps.map((r) => (
            <div
              key={r.id}
              className={`rep k-${r.kind}${ringSize(r) ? " ring" : ""}${r.id === sel ? " sel" : ""}${groupSel.includes(r.id) ? " picked" : ""}${selRep?.gid && r.gid === selRep.gid ? " mate" : ""}`}
              data-id={r.id}
              style={{ left: `${r.x}%`, top: `${r.y}%`, ...(isBoardSized(r) ? glyphSize(r) : null) }}
              tabIndex={0}
              role="button"
              aria-label={r.label || "Drawing"}
              onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setSel(r.id); } }}
              onClick={(e) => { if (!tool && !picking && !e.ctrlKey && !e.metaKey) setSel(r.id); }}
            >
              {figure(r)}
              {editingId === r.id ? (
                <input
                  className="lbl-edit"
                  defaultValue={r.label}
                  autoFocus
                  aria-label="Edit label"
                  style={{ width: Math.max(90, r.label.length * 8 + 32) }}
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
              ) : r.kind === "text" || !r.label ? null : (
                <span className="lbl" onDoubleClick={(e) => { e.stopPropagation(); openLabelEditor(r.id); }}>{r.label}</span>
              )}
            </div>
          ))}

          {/* Handles sit above every piece, so no neighbour or name can cover them. */}
          {selRep && !picking && (
            <div className="rep-top" data-id={selRep.id} style={{ left: `${selRep.x}%`, top: `${selRep.y}%`, ...(isBoardSized(selRep) ? glyphSize(selRep) : null) }}>
              <span className="ghost" aria-hidden="true">{figure(selRep)}</span>
              <span className="rot" data-rot={selRep.id} title="Drag to turn" style={handleAt(selRep)}><i /></span>
              {!client && <span className="rsz" data-rsz={selRep.id} title="Drag to resize"><i /></span>}
            </div>
          )}

          {drawPts.length > 1 && tool && (
            <svg className="drawlayer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d={toPath(drawPts)} fill="none" stroke={drawColor} {...strokeStyle(tool)} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
        </div>

        {selRep && !client && !picking && !tool && editingId === null && !dragRef.current && (
          pal && canColour(selRep) ? (
            <div className="b-pop b-pal" ref={floatRef} role="group" aria-label="Colour">
              {COLORS.map((c) => (
                <button
                  key={c} className="b-sw" data-c={c} aria-label={`Colour ${c}`}
                  aria-pressed={selRep.c.toLowerCase() === c.toLowerCase()}
                  onClick={() => { pushHist(); edit((r) => { r.c = c; }); setPal(false); }}
                ><i style={{ background: c }} /></button>
              ))}
              <label className="b-mix" title="Any colour">
                <input type="color" id="customCol" value={selRep.c} aria-label="Any other colour" onInput={(e) => { const v = e.currentTarget.value; edit((r) => { r.c = v; }); }} />
              </label>
            </div>
          ) : (
            <div className="b-pop b-tb" ref={floatRef} role="toolbar" aria-label="Selected piece">
              {canColour(selRep) && <button data-tb="colour" aria-label="Colour" title="Colour" onClick={() => setPal(true)}><i className="dot" style={{ background: selRep.c }} /></button>}
              <button data-tb="turn" aria-label="Turn" title="Turn" onClick={() => { pushHist(); edit((r) => { r.rot += 45; }); setMoves((m) => m + 1); }}><Icon n="turn" /></button>
              <button data-tb="dup" aria-label="Duplicate" title="Duplicate (Ctrl+D)" onClick={duplicateSel}><Icon n="copy" /></button>
              <button data-tb="edit" aria-label="Name, size and more" title="Name, size and more" onClick={() => setPanel("piece")}><Icon n="edit" /></button>
              <button data-tb="delete" aria-label="Remove" title="Remove (Del)" onClick={deleteSel}><Icon n="bin" /></button>
            </div>
          )
        )}

        {ctx && !client && (
          <div className="b-pop b-menu" id="ctxMenu" style={{ left: ctx.x, top: ctx.y }} role="menu" aria-label="Piece actions"
            onClickCapture={(e) => { if (Date.now() < menuLockedUntil.current) e.stopPropagation(); }}>
            <button data-act="front" onClick={() => { setCtx(null); bringFront(sel); }}>Bring to front</button>
            <button data-act="back" onClick={() => { setCtx(null); sendBack(sel); }}>Send to back <kbd>Ctrl+B</kbd></button>
            <button data-act="viewas" onClick={() => { setCtx(null); setPanel("piece"); }}>What they can see</button>
            <hr />
            <button data-act="group" onClick={() => { setCtx(null); groupAction(); }}>Group <kbd>Ctrl+G</kbd></button>
            {selRep?.gid && <button data-act="ungroup" onClick={() => { setCtx(null); ungroupAction(); }}>Ungroup</button>}
          </div>
        )}

        {moved && (
          <button className="b-fit" id="btnFit" onClick={() => setView(0, 0, 100)}><Icon n="fit" />{Math.round(zoomVal)}% · Fit</button>
        )}
        {!client && <div className="b-zoom" role="group" aria-label="Zoom">{zoomControls}</div>}
      </main>

      {!client && <section className="b-strip b-snaps" aria-label="Snapshots">{snapList}</section>}

      {!client && (
        <nav className="b-dock" aria-label="Board controls">
          <button id="dockAdd" onClick={() => { setSel(0); setMenu(null); setPanel(panel === "add" ? null : "add"); }}><Icon n="plus" />Add</button>
          <button onClick={undo}><Icon n="undo" />Undo</button>
          <button id="dockSnap" onClick={takeSnap}><Icon n="camera" />Snapshot</button>
          <button id="dockNotes" onClick={() => setPanel(panel === "notes" ? null : "notes")}><Icon n="note" />Notes</button>
          <button id="dockMore" {...menuButton("more")}><Icon n="more" />More</button>
        </nav>
      )}

      {panel && !client && (
        <aside className={`b-side at-${panel}`} aria-label={panel === "notes" ? "Private notes" : panel === "piece" ? "Selected piece" : panel === "add" ? "Add a piece" : panel === "objects" ? "Objects" : "Snapshots"}>
          <div className="b-tabs">
            {panel === "add" || panel === "objects" || panel === "snaps" ? (
              <h2>{panel === "add" ? "Add a piece" : panel === "objects" ? "Objects" : "Snapshots"}</h2>
            ) : (
              <>
                <button aria-pressed={panel === "piece"} onClick={() => setPanel("piece")}>Piece</button>
                <button aria-pressed={panel === "notes"} onClick={() => setPanel("notes")}>Private notes</button>
              </>
            )}
            <button className="shut" aria-label="Close panel" onClick={() => setPanel(null)}><Icon n="x" /></button>
          </div>
          <div className="b-body">
            {panel === "add" && (
              <div className="b-pieces">
                <button className="wide" id="addObjects" onClick={() => setPanel("objects")}><Icon n="things" />Objects: people, nature, bonds, home</button>
                {pieceButtons}
                <button data-tool="line" onClick={() => toolAction("line")}><span className="piece"><TokenSvg kind="line" color={INK} /></span>Line</button>
                <button data-tool="arrow" onClick={() => toolAction("arrow")}><Icon n="arrow" />Arrow</button>
                <button data-tool="text" onClick={() => toolAction("text")}><Icon n="text" />Text</button>
                <button data-tool="emoji" aria-expanded={sub === "emoji"} onClick={() => setSub(sub === "emoji" ? null : "emoji")}><Icon n="face" />Emoji</button>
                <button data-tool="image" onClick={() => toolAction("image")}><Icon n="picture" />Picture</button>
                <button data-tool="pen" onClick={() => toolAction("pen")}><Icon n="pen" />Draw</button>
              </div>
            )}
            {panel === "add" && sub === "emoji" && emojiGrid}
            {panel === "objects" && FIELD_GROUPS.map((g) => (
              <section key={g.name} className="b-group" aria-label={g.name}>
                <h3>{g.name}</h3>
                <div className="b-pieces">
                  {g.items.map((d) => (
                    <button
                      key={d.id} data-field={d.id} title={`Add ${d.label.toLowerCase()}`} draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", JSON.stringify({ field: d.id }));
                        e.dataTransfer.effectAllowed = "copy";
                      }}
                      onClick={() => {
                        addField(d);
                        if (window.matchMedia(SMALL).matches) setPanel(null);
                      }}
                    >
                      <span className={`piece${d.w === d.h ? "" : " long"}`}><FieldSvg id={d.id} color={d.c} /></span>
                      {d.label}
                    </button>
                  ))}
                </div>
              </section>
            ))}
            {panel === "snaps" && <div className="b-snaps">{snapList}</div>}
            {panel === "notes" && (
              <>
                <p className="b-lock"><Icon n="lock" /><span>Only you see these. Client view hides them, and they are never on your client&apos;s summary.</span></p>
                {info.intention && <p className="b-int"><b>Intention</b>{info.intention}</p>}
                <label>Session notes
                  <textarea id="sessNotes" rows={6} value={sessNotes} onChange={(e) => setSessNotes(e.currentTarget.value)} />
                </label>
                {selRep && (
                  <label>About {selRep.label || "this drawing"}
                    <textarea id="repNotes" rows={3} placeholder="What you notice about this piece" value={selRep.notes ?? ""} onChange={(e) => { const v = e.currentTarget.value; edit((r) => { r.notes = v; }); }} />
                  </label>
                )}
              </>
            )}
            {panel === "piece" && !selRep && <p className="b-lock">Tap a piece on the board to change its name, turn or size.</p>}
            {panel === "piece" && selRep && (
              <>
                <label>{selRep.kind === "text" ? "Text" : "Name"}
                  <input id="repLabel" value={selRep.label} onFocus={pushHist} onChange={(e) => { const v = e.target.value; edit((r) => { r.label = v; }); }} />
                </label>
                <label>Turn
                  <input type="range" id="rotRange" min={-180} max={180} value={(((selRep.rot + 180) % 360 + 360) % 360) - 180} onPointerDown={pushHist} onChange={(e) => { const v = +e.currentTarget.value; edit((r) => { r.rot = v; }); }} />
                </label>
                <label>Size
                  <input type="range" id="sizeRange" min={55} max={180} value={selRep.size} onPointerDown={pushHist} onChange={(e) => { const v = +e.currentTarget.value; edit((r) => { r.size = v; }); }} />
                </label>
                <div className="b-two">
                  <button className="line" onClick={() => bringFront(sel)}>Bring to front</button>
                  <button className="line" onClick={() => sendBack(sel)}>Send to back</button>
                </div>
                {selRep.kind !== "text" && !isBoardSized(selRep) && (
                  <div className="b-see">
                    <h3>{selRep.label} can see</h3>
                    {perspItems.length === 0 ? <p>No one else is on the board.</p> : (
                      <div className="b-view">
                        {perspItems.map((o) => {
                          const inCone = Math.abs(o.rel) <= 60;
                          const sz = Math.max(20, 64 - o.dist * 0.55) * (o.size / 100);
                          return (
                            <button key={o.id} className={inCone ? "" : "off"} title={inCone ? "In view" : "Out of view"} onClick={() => setSel(o.id)}>
                              <span style={{ width: sz, height: sz, display: "block" }}>
                                {isGlyphKind(o) ? <RepGlyph r={{ ...o, size: o.kind === "emoji" ? (sz / 52) * 100 : (sz / 170) * 100 }} /> : <TokenSvg kind={o.kind} color={o.c} />}
                              </span>
                              {o.label.split(" ")[0]}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <p>Left to right as they see it. Nearer is larger, and faded is out of view.</p>
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      )}

      {menu && !client && (
        <div className={`b-pop b-menu at-${menu}`} id={menu === "tools" ? "toolsPanel" : undefined} role="menu" aria-label={menu === "tools" ? "Tools" : menu === "phase" ? "Session phase" : "More"}>
          {menu === "phase" && PHASES.map((p, i) => (
            <button key={p} role="menuitemradio" aria-checked={i === phase} className={i === phase ? "cur" : ""} onClick={act(() => setPhase(i))}>{p}</button>
          ))}
          {menu === "tools" && (
            <>
              <button data-tool="text" onClick={() => toolAction("text")}><Icon n="text" />Text</button>
              <button data-tool="lines" aria-expanded={sub === "lines"} onClick={() => setSub(sub === "lines" ? null : "lines")}><Icon n="arrow" />Arrow or line</button>
              {sub === "lines" && (
                <div className="b-two">
                  <button className="line" data-tool="arrow" onClick={() => toolAction("arrow")}>Arrow</button>
                  <button className="line" data-tool="line" onClick={() => toolAction("line")}>Line</button>
                </div>
              )}
              <button data-tool="emoji" aria-expanded={sub === "emoji"} onClick={() => setSub(sub === "emoji" ? null : "emoji")}><Icon n="face" />Emoji</button>
              {sub === "emoji" && emojiGrid}
              <button data-tool="image" onClick={() => toolAction("image")}><Icon n="picture" />Picture</button>
              <button data-tool="pen" onClick={() => toolAction("pen")}><Icon n="pen" />Pen and brush</button>
              <hr />
              <button data-tool="group" onClick={() => toolAction("group")}><Icon n="group" />Group pieces</button>
              {selRep?.gid && <button data-tool="ungroup" onClick={() => toolAction("ungroup")}><Icon n="ungroup" />Ungroup</button>}
              <button className="not-small" data-tool="hand" aria-pressed={panMode} onClick={() => toolAction("hand")}><Icon n="move" />{panMode ? "Stop moving the board" : "Move the board"}</button>
              <button data-tool="background" onClick={() => toolAction("background")}><Icon n="drop" />Board background</button>
              <hr />
              <div className="b-row" role="group" aria-label="Pieces added per tap">
                <span>Add per tap</span>
                {[1, 2, 3].map((n) => (
                  <button key={n} data-dup={n} className={dupCount === n ? "on" : ""} aria-pressed={dupCount === n} onClick={() => setDupCount(n)}>{n}</button>
                ))}
              </div>
            </>
          )}
          {menu === "more" && (
            <>
              <div className="only-small">
                <button id="moreClient" onClick={act(enterClient)}><Icon n="eye" />Client view</button>
                <button id="moreSnaps" onClick={act(() => setPanel("snaps"))}><Icon n="camera" />Snapshots</button>
                <button onClick={() => setMenu("phase")}><Icon n="flag" />Phase</button>
                <button id="moreTools" onClick={() => setMenu("tools")}><Icon n="tools" />Tools</button>
                <button onClick={act(redo)}><Icon n="redo" />Redo</button>
                <div className="b-row">{zoomControls}</div>
                <button id="moreEnd" onClick={act(() => setDialog("end"))}><Icon n="end" />End session</button>
                <hr />
              </div>
              <button id="btnBlind" aria-pressed={blind} onClick={act(() => setBlind((b) => !b))}><Icon n="tag" />{blind ? "Show names" : "Hide names"}</button>
              <button id="btnGround" onClick={act(() => { setRunning(false); setShowGround(true); })}><Icon n="breath" />Grounding break</button>
              <button className="not-small" onClick={act(() => setDialog("keys"))}><Icon n="keys" />Keyboard shortcuts</button>
              {!saveProblem && <p className="b-saved">Saved {saveState}</p>}
            </>
          )}
        </div>
      )}

      {client && (
        <div className="b-pop b-exit">
          <button id="clientNames" aria-pressed={blind} onClick={() => setBlind((b) => !b)}><Icon n="tag" />{blind ? "Show names" : "Hide names"}</button>
          <button id="clientExit" onClick={() => setClient(false)}><Icon n="x" />Exit client view</button>
        </div>
      )}

      {dialog && (
        <div className="overlay on" onClick={(e) => { if (e.target === e.currentTarget) setDialog(null); }}>
          <div className="b-dialog" role="dialog" aria-modal="true" aria-labelledby="dlgTitle">
            {dialog === "end" ? (
              <>
                <h2 id="dlgTitle">End this session?</h2>
                <p>The timer stops and your summary opens. You can still come back to the board.</p>
                <div className="b-two">
                  <button className="line" autoFocus onClick={() => setDialog(null)}>Keep going</button>
                  <Link className="b-btn primary" id="endConfirm" href={`/summary?id=${roomId}`} onClick={() => { void endRoomInCloud(roomId, secs); }}>End session</Link>
                </div>
              </>
            ) : (
              <>
                <h2 id="dlgTitle">Keyboard shortcuts</h2>
                <dl>
                  {SHORTCUTS.map(([k, t]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{t}</dd></div>)}
                </dl>
                <button className="line" autoFocus onClick={() => setDialog(null)}>Close</button>
              </>
            )}
          </div>
        </div>
      )}

      {showGround && (
        <div className="overlay on" id="ground" role="dialog" aria-label="Grounding break">
          <div className="breath">
            <h2 className="serif" style={{ fontSize: 28 }}>Take a breath together</h2>
            <div className="bcircle">{breathWord}</div>
            <p style={{ color: "var(--muted)" }}>The timer on your screen is paused. Return when you’re ready. The board will wait.</p>
            <button className="primary" onClick={() => setShowGround(false)}>Back to the board</button>
          </div>
        </div>
      )}

      <div className={`toast${toastMsg ? " on" : ""}`} role="status">{toastMsg}</div>
    </section>
  );
}
