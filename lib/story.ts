import { fieldDef, ringSize } from "@/components/FieldSvg";
import type { Rep, Snapshot } from "./store";

export interface StoryStep {
  name: string;
  facts: string[];
}

/** Annotations, not representatives: they never "move" in the story. */
const SKIP = new Set(["text", "stroke", "line", "arrow"]);
/** Kinds drawn with a visible front. */
const FACING = new Set(["person", "child", "neutral"]);
const hasFront = (r: Rep) => FACING.has(r.kind) || (r.kind === "field" && !!fieldDef(r.glyph).faces);
const ASPECT = 1.55;
const MOVED = 5;
const TURNED = 20;

const offset = (a: Rep, b: Rep) => ({ dx: b.x - a.x, dy: (b.y - a.y) / ASPECT });
const dist = (a: Rep, b: Rep) => {
  const { dx, dy } = offset(a, b);
  return Math.hypot(dx, dy);
};
const angleGap = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
const list = (n: string[]) => (n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`);

/** The rep someone is looking at: nearest within 25 degrees of straight ahead. */
function facing(r: Rep, others: Rep[]): Rep | undefined {
  return others
    .filter((o) => {
      const { dx, dy } = offset(r, o);
      return o.id !== r.id && angleGap((Math.atan2(dy, dx) * 180) / Math.PI, r.rot - 90) <= 25;
    })
    .sort((a, b) => dist(r, a) - dist(r, b))[0];
}

function diff(before: Rep[], after: Rep[]): string[] {
  const facts: string[] = [];
  const old = new Map(before.map((r) => [r.id, r]));
  const now = new Set(after.map((r) => r.id));
  const added = after.filter((r) => !old.has(r.id)).map((r) => r.label);
  const removed = before.filter((r) => !now.has(r.id)).map((r) => r.label);
  if (added.length) facts.push(`${list(added)} joined the board`);
  for (const r of after) {
    const was = old.get(r.id);
    if (!was) continue;
    const did: string[] = [];
    if (dist(was, r) >= MOVED) {
      // Measured against where the others stood before, so the move is this rep's own.
      const change = after
        .filter((o) => o.id !== r.id && old.has(o.id))
        .map((o) => ({ o, d: dist(r, old.get(o.id)!) - dist(was, old.get(o.id)!) }));
      const closer = change.filter((c) => c.d <= -MOVED).sort((a, b) => a.d - b.d)[0];
      const away = change.filter((c) => c.d >= MOVED).sort((a, b) => b.d - a.d)[0];
      did.push(closer ? `moved closer to ${closer.o.label}` : away ? `moved away from ${away.o.label}` : "changed place");
    }
    if (hasFront(r) && angleGap(was.rot, r.rot) >= TURNED) {
      const f = facing(r, after);
      did.push(f ? `turned towards ${f.label}` : "turned");
    }
    if (did.length) facts.push(`${r.label} ${did.join(" and ")}`);
  }
  if (removed.length) facts.push(`${list(removed)} left the board`);
  return facts;
}

/** What visibly changed from snapshot to snapshot. Positions and turns only, no interpretation. */
export function movementStory(snaps: Snapshot[], final: Rep[]): StoryStep[] {
  if (!snaps.length) return [];
  const clean = (rs: Rep[]) => (rs ?? []).filter((r) => !SKIP.has(r.kind) && !ringSize(r) && r.label);
  const first = clean(snaps[0].state).map((r) => r.label);
  const steps: StoryStep[] = [
    { name: snapName(snaps[0], 0), facts: [first.length ? `On the board: ${list(first)}` : "The board was empty"] },
  ];
  for (let i = 1; i < snaps.length; i++) {
    const facts = diff(clean(snaps[i - 1].state), clean(snaps[i].state));
    steps.push({ name: snapName(snaps[i], i), facts: facts.length ? facts : ["No change in position"] });
  }
  const end = diff(clean(snaps[snaps.length - 1].state), clean(final));
  if (end.length) steps.push({ name: "At the end", facts: end });
  return steps;
}

export const defaultSnapName = (i: number) => (i === 0 ? "Beginning" : `Snapshot ${i + 1}`);

/** Names older versions gave automatically, whatever had happened in the session. */
const OLD_AUTO = /^(Set up|Mother turns|Movement|Turning point|Resolution|Integration)( \d+)?$/;

/** The facilitator's own name for a snapshot, or a plain numbered one. */
export const snapName = (s: Snapshot, i: number) => {
  const name = (s.name ?? "").trim();
  return name && (s.named || !OLD_AUTO.test(name)) ? name : defaultSnapName(i);
};
