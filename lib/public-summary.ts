type Json = Record<string, unknown>;

const reps = (v: unknown) =>
  Array.isArray(v) ? v.map(({ notes: _notes, ...rep }: Json) => rep) : [];

/**
 * What a client may see of a board. An allowlist on purpose: private session notes,
 * per-rep notes and any field added later stay on the server unless listed here.
 */
export function publicBoardState(boardState: unknown) {
  const b = (boardState ?? {}) as Json;
  return {
    reps: reps(b.reps),
    snaps: Array.isArray(b.snaps)
      ? b.snaps.map((s: Json) => ({ name: String(s.name ?? ""), named: s.named === true, state: reps(s.state) }))
      : [],
    skin: typeof b.skin === "string" ? b.skin : "linen",
    closing: typeof b.closing === "string" ? b.closing : "",
  };
}
