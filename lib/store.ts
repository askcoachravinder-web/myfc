export type RepKind =
  | "person"
  | "child"
  | "neutral"
  | "object"
  | "line"
  | "arrow"
  | "text"
  | "emoji"
  | "image"
  | "stroke"
  | "field";

export interface Rep {
  id: number;
  label: string;
  kind: RepKind;
  c: string;
  x: number;
  y: number;
  rot: number;
  size: number;
  notes: string;
  /** Kind payload: emoji glyph, image data URL, field object id (see FieldSvg), or stroke JSON (see StrokeData in RepGlyph). */
  glyph?: string;
  /** Group id (Group/Ungroup tools): reps sharing a gid drag together. */
  gid?: string;
}

export interface Snapshot {
  name: string;
  /** True once the facilitator typed the name. */
  named?: boolean;
  state: Rep[];
}

export interface RoomData {
  reps: Rep[];
  snaps: Snapshot[];
  moves: number;
  sessNotes: string;
  skin: string;
  /** Facilitator's closing words; written on the summary page, shown to the client. */
  closing?: string;
}

export interface RoomIndex {
  id: string;
  title: string;
  client: string;
  intention: string;
  updatedAt: string;
}

export const COLORS = [
  "#74B9E8", "#2456C8", "#7FD08A", "#1F7A3A",
  "#EC6FAE", "#D93A2B", "#F0B400", "#1F1F1F",
  "#F07D1A", "#7D8C6F", "#B5502A", "#5B6B8A",
  "#C9A227", "#8A7B5F",
];

export function defaultReps(): Rep[] {
  return [
    { id: 1, label: "Mother", kind: "person", c: "#7FD08A", x: 38, y: 42, rot: 55, size: 100, notes: "Shoulders tense when Daughter looks away." },
    { id: 2, label: "Daughter (client)", kind: "person", c: "#D93A2B", x: 62, y: 52, rot: -95, size: 95, notes: "Feels outside the circle." },
    { id: 3, label: "Father", kind: "person", c: "#2456C8", x: 30, y: 66, rot: 20, size: 105, notes: "" },
    { id: 4, label: "Grandmother", kind: "person", c: "#1F1F1F", x: 18, y: 30, rot: 130, size: 80, notes: "Longing reported." },
    { id: 5, label: "The symptom", kind: "object", c: "#F0B400", x: 74, y: 34, rot: 0, size: 70, notes: "" },
  ];
}

const ROOMS_KEY = "myfc:rooms";
const roomKey = (id: string) => `myfc:room:${id}`;

export function listRooms(): RoomIndex[] {
  try {
    return JSON.parse(localStorage.getItem(ROOMS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveRoomIndex(rooms: RoomIndex[]) {
  localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms));
}

export function loadRoom(id: string): RoomData | null {
  try {
    const raw = localStorage.getItem(roomKey(id));
    return raw ? (JSON.parse(raw) as RoomData) : null;
  } catch {
    return null;
  }
}

/** Returns false if this browser's storage is full (cloud rooms still sync). */
export function saveRoom(id: string, data: RoomData): boolean {
  let ok = true;
  data = { ...data, closing: data.closing ?? loadRoom(id)?.closing };
  try {
    localStorage.setItem(roomKey(id), JSON.stringify(data));
    const rooms = listRooms().map((r) =>
      r.id === id ? { ...r, updatedAt: new Date().toISOString() } : r
    );
    saveRoomIndex(rooms);
  } catch {
    // updatedAt stays old on purpose, so the newer cloud copy wins on next load.
    ok = false;
  }
  // Cloud autosave (database phase): localStorage stays the instant/offline
  // backstop; signed-in cloud rooms also sync to Neon, debounced.
  scheduleCloudSync(id, data);
  return ok;
}

/* ---------- Cloud sync (Neon via /api/rooms; signed-in users only) ---------- */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isCloudRoomId = (id: string) => UUID_RE.test(id);

const cloudTimers = new Map<string, ReturnType<typeof setTimeout>>();
/** Newest state not yet sent, and the request on its way, per room. */
const cloudPending = new Map<string, RoomData>();
const cloudInFlight = new Map<string, Promise<void>>();

function scheduleCloudSync(id: string, data: RoomData) {
  if (!isCloudRoomId(id) || typeof window === "undefined") return;
  const existing = cloudTimers.get(id);
  if (existing) clearTimeout(existing);
  cloudPending.set(id, data);
  cloudTimers.set(id, setTimeout(() => void flushCloudSync(id), 1200));
}

/** Send a waiting board save now; resolves when the cloud copy is up to date. */
export async function flushCloudSync(id: string): Promise<void> {
  const t = cloudTimers.get(id);
  if (t) clearTimeout(t);
  cloudTimers.delete(id);
  const data = cloudPending.get(id);
  cloudPending.delete(id);
  // One at a time, so an older save can never land after a newer one.
  await cloudInFlight.get(id);
  if (!data) return;
  const req = fetch(`/api/rooms/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ boardState: data }),
  }).then(
    () => undefined,
    () => undefined // Offline / signed out / DB down: the local copy remains authoritative.
  );
  cloudInFlight.set(id, req);
  await req;
  if (cloudInFlight.get(id) === req) cloudInFlight.delete(id);
}

export async function fetchCloudRooms(): Promise<RoomIndex[] | null> {
  try {
    const res = await fetch("/api/rooms");
    if (!res.ok) return null;
    const body = await res.json();
    return Array.isArray(body.rooms) ? body.rooms : null;
  } catch {
    return null;
  }
}

export async function createRoomInCloud(
  title: string,
  client: string,
  intention: string,
  boardState: RoomData
): Promise<string | null> {
  try {
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title || "Family", clientLabel: client, intention, boardState }),
    });
    if (!res.ok) return null;
    const body = await res.json();
    return typeof body.id === "string" ? body.id : null;
  } catch {
    return null;
  }
}

/** Remove a room from this browser (index + saved state) and cancel pending sync. */
export function deleteRoomLocal(id: string) {
  const t = cloudTimers.get(id);
  if (t) {
    clearTimeout(t);
    cloudTimers.delete(id);
  }
  cloudPending.delete(id);
  try {
    localStorage.removeItem(roomKey(id));
  } catch {
    // storage unavailable — index removal below still applies where possible
  }
  saveRoomIndex(listRooms().filter((r) => r.id !== id));
}

export async function deleteRoomFromCloud(id: string): Promise<boolean> {
  if (!isCloudRoomId(id)) return false;
  try {
    const res = await fetch(`/api/rooms/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function loadRoomFromCloud(
  id: string
): Promise<{
  data: RoomData;
  updatedAt: string;
  status?: string;
  startedAt?: string | null;
  title?: string;
  client?: string;
  intention?: string;
} | null> {
  if (!isCloudRoomId(id)) return null;
  try {
    const res = await fetch(`/api/rooms/${id}`);
    if (!res.ok) return null;
    const body = await res.json();
    if (!body.boardState || typeof body.boardState !== "object") return null;
    return {
      data: body.boardState as RoomData,
      updatedAt: body.updatedAt,
      status: body.status,
      startedAt: body.startedAt ?? null,
      title: body.title,
      client: body.client,
      intention: body.intention,
    };
  } catch {
    return null;
  }
}

export interface StartRoomResult {
  ok: boolean;
  startedAt?: string;
  error?: string;
}

/** Begin the timed session server-side (plan-gated). Local/demo rooms skip this. */
export async function startRoomInCloud(id: string): Promise<StartRoomResult> {
  if (!isCloudRoomId(id)) return { ok: true };
  try {
    const res = await fetch(`/api/rooms/${id}/start`, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: body.error || "start_failed" };
    return { ok: true, startedAt: body.startedAt };
  } catch {
    return { ok: false, error: "network" };
  }
}

/** End the timed session server-side. keepalive so it survives navigating to summary. */
export async function endRoomInCloud(id: string, liveSeconds: number): Promise<boolean> {
  if (!isCloudRoomId(id)) return false;
  // Best effort: summary still opens; a retry of End is idempotent server-side.
  const req = fetch(`/api/rooms/${id}/end`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ liveSeconds }),
    keepalive: true,
  }).then((r) => r.ok, () => false);
  endInFlight.set(id, req);
  const ok = await req;
  if (endInFlight.get(id) === req) endInFlight.delete(id);
  return ok;
}

/** An End request still on its way: the summary waits for it before asking about the link. */
const endInFlight = new Map<string, Promise<boolean>>();

/** Save closing words here and in the cloud. */
export function saveClosingLocal(id: string, closing: string): boolean {
  const data = loadRoom(id);
  if (!data) return false;
  try {
    localStorage.setItem(roomKey(id), JSON.stringify({ ...data, closing }));
    return true;
  } catch {
    return false;
  }
}

export async function saveClosingInCloud(id: string, closing: string): Promise<boolean> {
  if (!isCloudRoomId(id)) return false;
  try {
    const res = await fetch(`/api/rooms/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ closing }),
      keepalive: true,
    });
    return res.ok;
  } catch {
    return false;
  }
}

/* ---------- Summary share links (cloud rooms, ended sessions) ---------- */

export interface SummaryLinkState {
  active: boolean;
  status: string;
  /** Absolute URL when active. */
  url: string | null;
}

export async function getSummaryLink(id: string): Promise<SummaryLinkState | "signed_out" | null> {
  if (!isCloudRoomId(id)) return null;
  try {
    await endInFlight.get(id);
    const res = await fetch(`/api/rooms/${id}/summary-link`);
    if (res.status === 401) return "signed_out";
    if (!res.ok) return null;
    const body = await res.json();
    return {
      active: Boolean(body.active),
      status: body.status ?? "",
      url: body.url ? `${window.location.origin}${body.url}` : null,
    };
  } catch {
    return null;
  }
}

/** Create (or return the active) client share link. */
export async function createSummaryLink(
  id: string
): Promise<{ url: string | null; error: string | null }> {
  if (!isCloudRoomId(id)) return { url: null, error: "not_cloud" };
  try {
    const res = await fetch(`/api/rooms/${id}/summary-link`, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { url: null, error: body.error || "create_failed" };
    return { url: body.url ? `${window.location.origin}${body.url}` : null, error: null };
  } catch {
    return { url: null, error: "network" };
  }
}

export async function revokeSummaryLink(id: string): Promise<boolean> {
  if (!isCloudRoomId(id)) return false;
  try {
    const res = await fetch(`/api/rooms/${id}/summary-link`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
}

export interface PublicSummary {
  title: string;
  client: string;
  intention: string;
  endedAt: string | null;
  boardState: RoomData;
}

/** Public client summary by share token (no account needed). Null if invalid/revoked. */
export async function fetchPublicSummary(token: string): Promise<PublicSummary | null> {
  try {
    const res = await fetch(`/api/summary/${encodeURIComponent(token)}`);
    if (!res.ok) return null;
    const body = await res.json();
    if (!body.boardState || typeof body.boardState !== "object") return null;
    return {
      title: body.title || "Family",
      client: body.client || "",
      intention: body.intention || "",
      endedAt: body.endedAt ?? null,
      boardState: body.boardState as RoomData,
    };
  } catch {
    return null;
  }
}

export function createRoom(title: string, client: string, intention: string): RoomIndex {
  const room: RoomIndex = {
    id: crypto.randomUUID(),
    title: title || "Family",
    client,
    intention,
    updatedAt: new Date().toISOString(),
  };
  saveRoomIndex([room, ...listRooms()]);
  saveRoom(room.id, {
    reps: [],
    snaps: [],
    moves: 0,
    sessNotes: "",
    skin: "linen",
  });
  return room;
}
