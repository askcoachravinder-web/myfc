import type { CSSProperties } from "react";
import { FieldSvg, fieldDef, ringSize } from "@/components/FieldSvg";
import type { Rep } from "@/lib/store";

/** Tool-made kinds drawn by RepGlyph; every other kind uses TokenSvg / the line bar. */
export const isGlyphKind = (r: Rep) =>
  r.kind === "arrow" || r.kind === "text" || r.kind === "emoji" || r.kind === "image" || r.kind === "stroke" || r.kind === "field";

/** Kinds whose size is a share of the board rather than px. */
export const isBoardSized = (r: Rep) => r.kind === "stroke" || !!ringSize(r);

export interface StrokeData {
  t: "pen" | "brush";
  /** Points as board % offsets from the rep's own centre (so moving = changing x/y only). */
  p: [number, number][];
}

export function parseStroke(glyph?: string): StrokeData {
  try {
    const v = JSON.parse(glyph || "{}");
    const p = Array.isArray(v.p) ? v.p.filter((q: unknown) => Array.isArray(q) && q.length === 2) : [];
    return { t: v.t === "brush" ? "brush" : "pen", p };
  } catch {
    return { t: "pen", p: [] };
  }
}

export const strokeStyle = (t: "pen" | "brush") =>
  t === "brush" ? { strokeWidth: 12, strokeOpacity: 0.5 } : { strokeWidth: 3, strokeOpacity: 1 };

export const toPath = (p: [number, number][]) => p.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join(" ");

function strokeBox(r: Rep) {
  const { p } = parseStroke(r.glyph);
  const w = Math.max(1, 2 * Math.max(0, ...p.map((q) => Math.abs(q[0]))));
  const h = Math.max(1, 2 * Math.max(0, ...p.map((q) => Math.abs(q[1]))));
  return { w, h };
}

/** Size of the drawn figure. Strokes and the boundary circle are in % of the board, everything else in px. */
export function glyphSize(r: Rep): CSSProperties {
  const k = r.size / 100;
  if (r.kind === "stroke") {
    const { w, h } = strokeBox(r);
    return { width: `${w * k}%`, height: `${h * k}%` };
  }
  const ring = ringSize(r);
  if (ring) return { width: `${ring.w * k}%`, height: `${ring.h * k}%` };
  if (r.kind === "field") {
    const d = fieldDef(r.glyph);
    return { width: d.w * k, height: d.h * k };
  }
  if (r.kind === "arrow") return { width: 170 * k, height: 24 };
  if (r.kind === "image") return { width: 120 * k, height: "auto" };
  if (r.kind === "text") return { width: "max-content", height: "auto" };
  return { width: 52 * k, height: 52 * k };
}

export function RepGlyph({ r }: { r: Rep }) {
  const k = r.size / 100;
  if (r.kind === "arrow") {
    const w = 170 * k;
    return (
      <svg viewBox={`0 0 ${w} 24`} aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
        <path
          d={`M3 12 H${w - 5} M${w - 16} 3 L${w - 4} 12 L${w - 16} 21`}
          fill="none" stroke={r.c} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (r.kind === "text")
    return (
      <span className="rep-text" style={{ color: r.c, fontSize: 20 * k, lineHeight: 1.25, fontWeight: 600, whiteSpace: "nowrap" }}>
        {r.label}
      </span>
    );
  if (r.kind === "field") return <FieldSvg id={r.glyph} color={r.c} />;
  if (r.kind === "emoji")
    return <span aria-hidden="true" style={{ fontSize: 42 * k, lineHeight: 1 }}>{r.glyph}</span>;
  if (r.kind === "image")
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={r.glyph} alt={r.label} draggable={false} style={{ width: "100%", height: "auto", display: "block", borderRadius: 6 }} />;
  const { t, p } = parseStroke(r.glyph);
  const { w, h } = strokeBox(r);
  const d = toPath(p);
  return (
    <svg
      viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true"
      style={{ width: "100%", height: "100%", display: "block", overflow: "visible", filter: "none" }}
    >
      <path d={d} fill="none" stroke={r.c} {...strokeStyle(t)} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * Topmost drawing whose line passes within `tol` px of a point (px from the board's top-left).
 * Done by geometry because browser hit-testing of stretched SVG strokes is unreliable,
 * and so that the empty part of a drawing's box never blocks what is under it.
 */
export function strokeAt(reps: Rep[], px: number, py: number, W: number, H: number, tol = 12): Rep | null {
  for (let i = reps.length - 1; i >= 0; i--) {
    const r = reps[i];
    if (r.kind !== "stroke") continue;
    const k = r.size / 100;
    const a = (-r.rot * Math.PI) / 180;
    const dx = px - (r.x * W) / 100;
    const dy = py - (r.y * H) / 100;
    const x = (dx * Math.cos(a) - dy * Math.sin(a)) / k;
    const y = (dx * Math.sin(a) + dy * Math.cos(a)) / k;
    const pts = parseStroke(r.glyph).p.map((q) => [(q[0] * W) / 100, (q[1] * H) / 100]);
    for (let n = 1; n < pts.length; n++) {
      const [ax, ay] = pts[n - 1];
      const vx = pts[n][0] - ax;
      const vy = pts[n][1] - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
      if (Math.hypot(x - ax - t * vx, y - ay - t * vy) * k <= tol) return r;
    }
  }
  return null;
}

/** Topmost boundary circle whose line is near a point. Its middle stays free for the pieces inside. */
export function ringAt(reps: Rep[], px: number, py: number, W: number, H: number, tol = 14): Rep | null {
  for (let i = reps.length - 1; i >= 0; i--) {
    const r = reps[i];
    const ring = ringSize(r);
    if (!ring) continue;
    const a = (-r.rot * Math.PI) / 180;
    const dx = px - (r.x * W) / 100;
    const dy = py - (r.y * H) / 100;
    const rx = (ring.w * r.size * W) / 20000;
    const ry = (ring.h * r.size * H) / 20000;
    const d = Math.hypot((dx * Math.cos(a) - dy * Math.sin(a)) / rx, (dx * Math.sin(a) + dy * Math.cos(a)) / ry);
    if (Math.abs(d - 1) * Math.min(rx, ry) <= tol) return r;
  }
  return null;
}

/** Shrink a chosen picture so boards stay small enough to autosave. */
export async function fileToDataUrl(file: File, max = 400): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(img.naturalWidth * s));
    cv.height = Math.max(1, Math.round(img.naturalHeight * s));
    cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
    const webp = cv.toDataURL("image/webp", 0.82);
    // Browsers without WebP export return PNG; use JPEG there for photos.
    return webp.startsWith("data:image/webp") || file.type !== "image/jpeg" ? webp : cv.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}
