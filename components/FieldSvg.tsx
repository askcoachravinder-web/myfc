import type { ReactNode } from "react";
import { useSoftPaint } from "@/components/softPaint";

/** Field objects: the drawn pieces. A rep stores the id in `glyph`; lib/pieces.ts says where each is offered. */
export interface FieldDef {
  id: string;
  label: string;
  c: string;
  /** Drawing size, in px on the board at 100%. */
  w: number;
  h: number;
  /** Has a visible front, so turning it means something. */
  faces?: boolean;
}

const FIELD_DEFS: FieldDef[] = [
  { id: "man", label: "Man", c: "#2456C8", w: 72, h: 72, faces: true },
  { id: "woman", label: "Woman", c: "#D93A2B", w: 72, h: 72, faces: true },
  { id: "boy", label: "Boy", c: "#74B9E8", w: 54, h: 54, faces: true },
  { id: "girl", label: "Girl", c: "#EC6FAE", w: 54, h: 54, faces: true },
  { id: "elder", label: "Elder", c: "#5B6B8A", w: 72, h: 72, faces: true },
  { id: "stone", label: "Stone", c: "#8C8A84", w: 60, h: 60 },
  { id: "crystal", label: "Crystal", c: "#8E7CC3", w: 60, h: 60 },
  { id: "water", label: "Water", c: "#74B9E8", w: 68, h: 68 },
  { id: "flame", label: "Flame", c: "#F07D1A", w: 60, h: 60 },
  { id: "feather", label: "Feather", c: "#7FA3BF", w: 64, h: 64 },
  { id: "flower", label: "Flower", c: "#EC6FAE", w: 60, h: 60 },
  { id: "rope", label: "Rope", c: "#C2965A", w: 170, h: 24 },
  { id: "chain", label: "Chain", c: "#8A8D93", w: 170, h: 24 },
  { id: "barrier", label: "Barrier", c: "#A9713F", w: 140, h: 32 },
  { id: "circle", label: "Circle", c: "#B5502A", w: 240, h: 240 },
  { id: "house", label: "House", c: "#B5502A", w: 76, h: 76 },
  { id: "door", label: "Door", c: "#A9713F", w: 72, h: 72 },
  { id: "chair", label: "Empty chair", c: "#8A7B5F", w: 64, h: 64, faces: true },
  { id: "mirror", label: "Mirror", c: "#C9A227", w: 76, h: 76 },
  { id: "tree", label: "Tree", c: "#5E8C4A", w: 76, h: 76 },
  { id: "dog", label: "Dog", c: "#A9713F", w: 60, h: 60 },
  { id: "dove", label: "Dove", c: "#8FA9C4", w: 68, h: 68 },
];

const ALL = new Map(FIELD_DEFS.map((d) => [d.id, d]));
/** An id this version doesn't know (from a newer one) still shows as a stone. */
export const fieldDef = (glyph?: string): FieldDef => ALL.get((glyph ?? "").split(":")[0]) ?? ALL.get("stone")!;

/**
 * The boundary circle is sized in % of the board ("circle:width:height"), like drawings are.
 * Whoever stands inside it then stays inside on a phone, on a laptop and on the summary.
 */
export function ringSize(r: { kind: string; glyph?: string }): { w: number; h: number } | null {
  if (r.kind !== "field" || !r.glyph?.startsWith("circle")) return null;
  const [, w, h] = r.glyph.split(":").map(Number);
  return { w: w > 0 ? w : 30, h: h > 0 ? h : 40 };
}

/** One colour per object; lighter and darker parts are white or ink laid over it, so recolouring just works. */
const HI = "rgba(255,255,255,.62)";
const HI2 = "rgba(255,255,255,.3)";
const LO = "rgba(43,38,32,.28)";
const INK = "#2B2620";

/** Head seen from above, nose pointing the way they face (up). */
const head = (c: string, r = 19) => (
  <>
    <path d={`M42 ${50 - r + 3} L50 ${50 - r - 10} L58 ${50 - r + 3} Z`} fill={c} />
    <path d={`M42 ${50 - r + 3} L50 ${50 - r - 10} L58 ${50 - r + 3} Z`} fill={HI} />
    <circle cx="50" cy="50" r={r} fill={c} />
    <circle cx="50" cy="50" r={r} fill={HI} />
  </>
);

const petals = (c: string) =>
  [0, 60, 120, 180, 240, 300].map((a) => (
    <g key={a} transform={`rotate(${a} 50 50)`}>
      <ellipse cx="50" cy="25" rx="15" ry="20" fill={c} />
      <path d="M50 38 V20" stroke={HI} strokeWidth="3" strokeLinecap="round" />
    </g>
  ));

const DRAW: Record<string, (c: string) => ReactNode> = {
  man: (c) => (
    <>
      <path d="M22 36 H78 Q96 36 96 54 V62 Q96 76 82 76 H18 Q4 76 4 62 V54 Q4 36 22 36 Z" fill={c} />
      {head(c)}
    </>
  ),
  woman: (c) => (
    <>
      <ellipse cx="50" cy="58" rx="42" ry="24" fill={c} />
      <path d="M27 48 Q27 26 50 26 Q73 26 73 48 V78 Q73 92 50 92 Q27 92 27 78 Z" fill={c} />
      <path d="M27 48 Q27 26 50 26 Q73 26 73 48 V78 Q73 92 50 92 Q27 92 27 78 Z" fill={LO} />
      {head(c, 18)}
    </>
  ),
  boy: (c) => (
    <>
      <path d="M22 40 H78 Q92 40 92 56 V62 Q92 76 78 76 H22 Q8 76 8 62 V56 Q8 40 22 40 Z" fill={c} />
      {head(c, 23)}
      <path d="M27 48 A23 23 0 0 1 73 48 Z" fill={c} />
      <path d="M27 48 A23 23 0 0 1 73 48 Z" fill={LO} />
      <path d="M30 34 Q50 4 70 34 Q50 24 30 34 Z" fill={c} />
    </>
  ),
  girl: (c) => (
    <>
      <ellipse cx="50" cy="62" rx="38" ry="22" fill={c} />
      {[18, 82].map((x) => (
        <g key={x}>
          <circle cx={x} cy="46" r="13" fill={c} />
          <circle cx={x} cy="46" r="13" fill={LO} />
        </g>
      ))}
      {head(c, 23)}
    </>
  ),
  elder: (c) => (
    <>
      <path d="M84 12 V62" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M50 36 C80 36 94 50 92 66 C90 82 70 90 50 90 C30 90 10 82 8 66 C6 50 20 36 50 36 Z" fill={c} />
      <path d="M18 62 Q50 92 82 62" fill="none" stroke={HI2} strokeWidth="6" strokeLinecap="round" />
      {head(c, 20)}
      <path d="M30 50 A20 20 0 0 0 70 50 Q50 62 30 50 Z" fill="#fff" />
    </>
  ),
  stone: (c) => (
    <>
      <path d="M22 28 Q38 10 62 16 Q88 22 93 48 Q97 74 74 84 Q44 94 20 80 Q2 68 8 48 Q11 36 22 28 Z" fill={c} />
      <path d="M26 34 Q40 20 60 24 Q44 32 36 46 Q26 48 26 34 Z" fill={HI2} />
      <path d="M93 48 Q97 74 74 84 Q44 94 20 80 Q62 82 93 48 Z" fill={LO} />
    </>
  ),
  crystal: (c) => (
    <>
      <path d="M50 4 L74 26 V74 L50 96 L26 74 V26 Z" fill={c} />
      <path d="M50 4 L42 30 V70 L50 96 L26 74 V26 Z" fill={HI2} />
      <path d="M50 4 L74 26 L60 30 V70 L74 74 V26 Z M60 70 L74 74 L50 96 Z" fill={LO} />
      <path d="M42 30 H60" stroke={HI} strokeWidth="2.5" />
    </>
  ),
  water: (c) => (
    <>
      <circle cx="50" cy="50" r="47" fill="#8A7B5F" />
      <circle cx="50" cy="50" r="38" fill={c} />
      <path d="M28 44 q7 -8 14 0 t14 0 t14 0 M34 60 q7 -8 14 0 t14 0" fill="none" stroke={HI} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  flame: (c) => (
    <>
      <rect x="34" y="58" width="32" height="38" rx="4" fill="#FFFDF8" stroke={LO} strokeWidth="3" />
      <path d="M50 58 V50" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M50 3 Q70 24 68 38 Q66 53 50 53 Q34 53 32 38 Q31 24 50 3 Z" fill={c} />
      <path d="M50 24 Q60 35 58 42 Q56 49 50 49 Q44 49 42 42 Q41 35 50 24 Z" fill={HI} />
    </>
  ),
  feather: (c) => (
    <g transform="rotate(38 50 50)">
      <path d="M50 -4 C66 8 71 36 65 62 L59 57 L61 72 Q56 79 50 81 Q42 78 36 70 L42 66 L34 58 C28 34 36 8 50 -4 Z" fill={c} />
      <path d="M50 -4 C66 8 71 36 65 62 L59 57 L61 72 Q56 79 50 81 Z" fill={LO} />
      <path d="M50 24 L39 14 M50 38 L36 27 M50 52 L36 41 M50 66 L41 57 M50 24 L60 14 M50 38 L64 27 M50 52 L64 41" stroke={HI} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M50 8 V106" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    </g>
  ),
  flower: (c) => (
    <>
      {petals(c)}
      <circle cx="50" cy="50" r="14" fill="#F0B400" />
    </>
  ),
  tree: (c) => (
    <>
      <path d="M43 58 H57 L61 96 H39 Z" fill="#8A6A45" />
      <path d="M50 4 Q68 4 72 19 Q90 22 90 40 Q90 60 70 62 Q50 72 30 62 Q10 60 10 40 Q10 22 28 19 Q32 4 50 4 Z" fill={c} />
      <path d="M90 40 Q90 60 70 62 Q50 72 30 62 Q18 61 13 51 Q34 60 56 52 Q80 46 84 27 Q90 32 90 40 Z" fill={LO} />
      <path d="M26 34 Q30 26 38 26 M44 16 Q50 11 57 14" fill="none" stroke={HI} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  dog: (c) => (
    <>
      <path d="M24 22 Q50 6 76 22 Q84 44 74 66 Q66 92 50 92 Q34 92 26 66 Q16 44 24 22 Z" fill={c} />
      <path d="M28 18 Q8 14 5 36 Q3 58 15 64 Q26 60 28 40 Z M72 18 Q92 14 95 36 Q97 58 85 64 Q74 60 72 40 Z" fill={c} />
      <path d="M28 18 Q8 14 5 36 Q3 58 15 64 Q26 60 28 40 Z M72 18 Q92 14 95 36 Q97 58 85 64 Q74 60 72 40 Z" fill={LO} />
      <ellipse cx="50" cy="70" rx="19" ry="18" fill={HI} />
      <circle cx="37" cy="42" r="4.5" fill={INK} />
      <circle cx="63" cy="42" r="4.5" fill={INK} />
      <path d="M41 58 H59 Q59 68 50 69 Q41 68 41 58 Z" fill={INK} />
      <path d="M50 68 V76 M41 78 Q46 82 50 76 Q54 82 59 78" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  dove: (c) => (
    <>
      <path d="M95 38 L82 31 Q76 24 68 28 Q60 32 58 42 Q42 44 30 60 L5 66 L16 74 L10 84 L32 78 Q62 84 76 62 Q82 52 82 42 Z" fill={c} />
      <path d="M95 38 L82 31 Q76 24 68 28 Q60 32 58 42 Q42 44 30 60 L5 66 L16 74 L10 84 L32 78 Q62 84 76 62 Q82 52 82 42 Z" fill={HI} />
      <path d="M62 56 Q58 20 26 6 Q26 18 30 25 Q22 23 17 24 Q22 35 30 41 Q25 42 22 44 Q32 58 48 62 Z" fill={c} />
      <path d="M95 38 L82 33 V43 Z" fill="#F0B400" />
      <circle cx="75" cy="35" r="2.8" fill={INK} />
    </>
  ),
  rope: (c) => (
    <>
      <path d="M8 12 H162" stroke={c} strokeWidth="13" strokeLinecap="round" />
      <path d={Array.from({ length: 13 }, (_, i) => `M${12 + i * 12} 17.5 Q${17 + i * 12} 15 ${18 + i * 12} 6.5`).join(" ")} fill="none" stroke={INK} strokeOpacity=".5" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  chain: (c) => (
    <>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={4 + i * 43.5} y="4" width="31" height="16" rx="8" fill="none" stroke={c} strokeWidth="5.5" />
      ))}
      {[0, 1, 2].map((i) => <path key={i} d={`M${27 + i * 43.5} 12 H${55 + i * 43.5}`} stroke={c} strokeWidth="6.5" strokeLinecap="round" />)}
      {[0, 1, 2].map((i) => <path key={i} d={`M${27 + i * 43.5} 12 H${55 + i * 43.5}`} stroke={LO} strokeWidth="6.5" strokeLinecap="round" />)}
    </>
  ),
  barrier: (c) => (
    <>
      <rect x="2" y="2" width="136" height="28" rx="4" fill={c} />
      <path d="M2 24 H138 V26 Q138 30 134 30 H6 Q2 30 2 26 Z" fill={LO} />
      <path d="M12 10 H58 M72 10 H126 M24 17 H88 M102 17 H118" stroke={INK} strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  circle: (c) => <circle cx="50" cy="50" r="49" fill="none" stroke={c} strokeWidth="6" vectorEffect="non-scaling-stroke" />,
  house: (c) => (
    <>
      <rect x="17" y="44" width="66" height="50" rx="3" fill={c} />
      <rect x="17" y="44" width="66" height="50" rx="3" fill={HI} />
      <path d="M50 6 L95 46 Q97 52 90 52 H10 Q3 52 5 46 Z" fill={c} />
      <path d="M42 94 V70 Q42 64 50 64 Q58 64 58 70 V94 Z" fill={c} />
    </>
  ),
  door: (c) => (
    <>
      <path d="M20 96 V10 Q20 4 26 4 H74 Q80 4 80 10 V96" fill={INK} fillOpacity=".72" />
      <path d="M20 96 V10 Q20 4 26 4 H74 Q80 4 80 10 V96" fill="none" stroke={c} strokeWidth="8" strokeLinejoin="round" />
      <path d="M22 8 L58 18 V97 L22 96 Z" fill={c} />
      <path d="M22 8 L58 18 V97 L22 96 Z" fill={HI2} />
      <circle cx="50" cy="58" r="4" fill={INK} />
      <path d="M8 96 H92" stroke={c} strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  chair: (c) => (
    <>
      <rect x="12" y="26" width="13" height="56" rx="6.5" fill={c} />
      <rect x="75" y="26" width="13" height="56" rx="6.5" fill={c} />
      <rect x="22" y="14" width="56" height="62" rx="9" fill={c} />
      <rect x="22" y="14" width="56" height="62" rx="9" fill={HI} />
      <rect x="10" y="72" width="80" height="18" rx="9" fill={c} />
      <rect x="10" y="72" width="80" height="18" rx="9" fill={LO} />
    </>
  ),
  mirror: (c) => (
    <>
      <path d="M50 78 V92 M30 94 H70" stroke={c} strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="50" cy="42" rx="33" ry="40" fill={c} />
      <ellipse cx="50" cy="42" rx="25" ry="32" fill="#DDEBF0" />
      <path d="M36 46 L54 22 M44 58 L66 30" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
};

export function FieldSvg({ id, color }: { id?: string; color: string }) {
  const d = fieldDef(id);
  const soft = useSoftPaint(color, d.w === d.h ? undefined : d.h);
  const flat = d.id === "circle"; // only an outline
  return (
    <svg
      viewBox={d.w === d.h ? "0 0 100 100" : `0 0 ${d.w} ${d.h}`} preserveAspectRatio={d.id === "circle" ? "none" : undefined}
      aria-hidden="true" style={{ width: "100%", height: "100%", display: "block", overflow: "visible" }}
    >
      {!flat && soft.defs}
      {DRAW[d.id](flat ? color : soft.paint)}
    </svg>
  );
}
