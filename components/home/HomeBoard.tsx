"use client";

import { useRef, useState } from "react";
import { HomeIcon } from "./HomeIcon";
import s from "./home.module.css";

interface Piece { id: string; name: string; x: number; y: number; f: number; size: number; c1: string; c2: string }
interface Snap { n: number; name: string; pieces: Piece[] }

/** Place in percent of the board; `f` is the way the piece faces, 0 = up. */
const START: Piece[] = [
  { id: "you", name: "You", x: 50, y: 66, f: 330, size: 1, c1: "#ddd6fe", c2: "#7c3aed" },
  { id: "mother", name: "Mother", x: 29, y: 30, f: 148, size: 0.95, c1: "#fecdd3", c2: "#e11d48" },
  { id: "father", name: "Father", x: 71, y: 30, f: 212, size: 0.95, c1: "#bae6fd", c2: "#0284c7" },
  { id: "grandma", name: "Grandma", x: 13, y: 62, f: 270, size: 0.75, c1: "#fde68a", c2: "#b45309" },
];
const PAIRS = [["you", "mother"], ["you", "father"], ["mother", "grandma"]];
const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -4], ArrowDown: [0, 4],
};
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const at = (p: Piece, x: number, y: number) => ({ ...p, x: clamp(x, 9, 91), y: clamp(y, 12, 84) });

/** A small working copy of the board. Nothing here is saved. */
export function HomeBoard() {
  const [pieces, setPieces] = useState(START);
  const [sel, setSel] = useState("you");
  const [log, setLog] = useState([{ n: 1, text: "Grandma is placed, turned away" }]);
  const [snaps, setSnaps] = useState<Snap[]>([{ n: 1, name: "Beginning", pieces: START }]);
  const [flash, setFlash] = useState(0);
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; x0: number; y0: number; moved: boolean } | null>(null);
  const count = useRef(1);

  const say = (text: string) => setLog((l) => [{ n: ++count.current, text }, ...l].slice(0, 3));
  const change = (id: string, fn: (p: Piece) => Piece) => setPieces((all) => all.map((p) => (p.id === id ? fn(p) : p)));
  const current = pieces.find((p) => p.id === sel)!;

  const point = (e: React.PointerEvent) => {
    const b = board.current!.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * 100, y: ((e.clientY - b.top) / b.height) * 100 };
  };

  const turn = () => {
    const f = current.f + 45;
    change(sel, (p) => ({ ...p, f }));
    const b = board.current!.getBoundingClientRect();
    const seen = pieces.find((o) => {
      if (o.id === sel) return false;
      const angle = (Math.atan2((o.x - current.x) * b.width, (current.y - o.y) * b.height) * 180) / Math.PI;
      return Math.abs(((((f - angle) % 360) + 540) % 360) - 180) <= 25;
    });
    say(seen ? `${current.name} turned toward ${seen.name}` : `${current.name} turned`);
  };
  const resize = (by: number) => {
    const size = clamp(current.size + by, 0.6, 1.5);
    if (size === current.size) return;
    change(sel, (p) => ({ ...p, size }));
    say(`${current.name} ${by > 0 ? "grew" : "became smaller"}`);
  };
  const snapshot = () => {
    const n = snaps[snaps.length - 1].n + 1;
    // The first one always stays, so there is a way back to the beginning.
    setSnaps([snaps[0], ...snaps.slice(1).slice(-2), { n, name: `Snapshot ${n}`, pieces }]);
    setFlash(n);
    say(`Snapshot ${n} saved`);
  };
  const restore = (snap: Snap) => {
    setPieces(snap.pieces);
    say(`Back to ${snap.name}`);
  };

  return (
    <div className={`${s.glass} ${s.panel}`} id="board">
      <div className={s.tools} role="toolbar" aria-label={`Change ${current.name}`}>
        <span className={s.picked}><i style={{ background: current.c2 }} />{current.name}</span>
        <button type="button" onClick={turn}><HomeIcon n="turn" size={16} />Turn</button>
        <button type="button" onClick={() => resize(-0.15)} aria-label="Smaller" title="Smaller"><HomeIcon n="minus" size={16} /></button>
        <button type="button" onClick={() => resize(0.15)} aria-label="Bigger" title="Bigger"><HomeIcon n="plus" size={16} /></button>
        <button type="button" onClick={snapshot}><HomeIcon n="camera" size={16} />Snapshot</button>
      </div>

      <div className={s.board} ref={board} role="group" aria-label="Sample constellation. Drag a piece, or use the arrow keys.">
        <svg className={s.wires} aria-hidden="true">
          {PAIRS.map(([a, b]) => {
            const A = pieces.find((p) => p.id === a)!, B = pieces.find((p) => p.id === b)!;
            return <line key={a + b} x1={`${A.x}%`} y1={`${A.y}%`} x2={`${B.x}%`} y2={`${B.y}%`} />;
          })}
        </svg>
        {pieces.map((p) => (
          <button
            key={p.id} type="button" className={`${s.piece} ${p.id === sel ? s.sel : ""}`}
            aria-label={p.name} aria-pressed={p.id === sel}
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: 60 * p.size, height: 60 * p.size }}
            onFocus={() => setSel(p.id)}
            onClick={() => setSel(p.id)}
            onKeyDown={(e) => {
              const k = KEYS[e.key];
              if (!k) return;
              e.preventDefault();
              change(p.id, (q) => at(q, q.x + k[0], q.y + k[1]));
              if (!e.repeat) say(`${p.name} moved`);
            }}
            onPointerDown={(e) => {
              if (e.button !== 0 || drag.current) return;
              setSel(p.id);
              e.currentTarget.setPointerCapture(e.pointerId);
              const m = point(e);
              drag.current = { id: p.id, dx: p.x - m.x, dy: p.y - m.y, x0: m.x, y0: m.y, moved: false };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (d?.id !== p.id) return;
              const m = point(e);
              if (Math.hypot(m.x - d.x0, m.y - d.y0) > 1) d.moved = true;
              if (d.moved) change(p.id, (q) => at(q, m.x + d.dx, m.y + d.dy));
            }}
            onPointerUp={() => {
              if (drag.current?.id !== p.id) return;
              if (drag.current.moved) say(`${p.name} moved`);
              drag.current = null;
            }}
            onPointerCancel={() => { drag.current = null; }}
          >
            <span className={s.body} style={{ background: `radial-gradient(circle at 34% 30%,${p.c1},${p.c2} 74%)`, transform: `rotate(${p.f}deg)` }} />
            <span className={s.label}>{p.name}</span>
          </button>
        ))}
        {flash > 0 && <span key={flash} className={s.flash} aria-hidden="true" />}
      </div>

      <div className={s.foot}>
        <ol className={s.log} aria-label="What happened" aria-live="polite">
          {log.map((l) => <li key={l.n}>{l.text}</li>)}
        </ol>
        <div className={s.snaps} role="group" aria-label="Go back to a snapshot">
          {snaps.map((x) => <button type="button" key={x.n} title={`Go back to ${x.name}`} onClick={() => restore(x)}>{x.name}</button>)}
        </div>
      </div>
      <p className={s.cap}>Try it here: drag anyone, then turn them. Tap a snapshot to go back.</p>
    </div>
  );
}
