import type { RepKind } from "@/lib/store";

const PAC = "M50 50 L19 11 A50 50 0 1 0 81 11 Z";

export function TokenSvg({ kind, color }: { kind: RepKind; color: string }) {
  if (kind === "line")
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
        <line x1="4" y1="50" x2="96" y2="50" stroke={color} strokeWidth="9" strokeLinecap="round" />
      </svg>
    );
  if (kind === "object")
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
        <path d="M50 5 L95 50 L50 95 L5 50 Z" fill={color} />
      </svg>
    );
  if (kind === "neutral")
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
        <path d="M50 8 L92 88 L8 88 Z" fill={color} />
      </svg>
    );
  if (kind === "child")
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
        <path d="M14 14 H36 L50 33 L64 14 H86 Q92 14 92 22 V82 Q92 90 84 90 H16 Q8 90 8 82 V22 Q8 14 14 14 Z" fill={color} />
      </svg>
    );
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
      <path d={PAC} fill={color} />
    </svg>
  );
}
