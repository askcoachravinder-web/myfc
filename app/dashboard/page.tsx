"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createRoom,
  createRoomInCloud,
  defaultReps,
  deleteRoomFromCloud,
  deleteRoomLocal,
  fetchCloudRooms,
  isCloudRoomId,
  listRooms,
  saveRoom,
  saveRoomIndex,
  type RoomIndex,
} from "@/lib/store";
import { useSession } from "@/lib/auth-client";

export default function DashboardPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<RoomIndex[]>([]);
  const [title, setTitle] = useState("Family");
  const [client, setClient] = useState("");
  const [intention, setIntention] = useState("");
  const [user, setUser] = useState<string>("");
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);

  useEffect(() => {
    setRooms(listRooms());
    try {
      setUser(JSON.parse(localStorage.getItem("myfc:user") || "null")?.email || "");
    } catch {
      setUser("");
    }
  }, []);

  // Signed in: merge cloud rooms (Neon) over local copies; cloud wins per room.
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchCloudRooms().then((cloud) => {
      if (cancelled || !cloud) return;
      setRooms((prev) => {
        const byId = new Map(prev.map((r) => [r.id, r]));
        for (const r of cloud) byId.set(r.id, r);
        return [...byId.values()].sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      });
    });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signedIn) {
      const defaults = { reps: defaultReps(), snaps: [], moves: 0, sessNotes: "", skin: "linen" };
      const cloudId = await createRoomInCloud(title, client, intention, defaults);
      if (cloudId) {
        const idx: RoomIndex = {
          id: cloudId,
          title: title || "Family",
          client,
          intention,
          updatedAt: new Date().toISOString(),
        };
        saveRoomIndex([idx, ...listRooms().filter((r) => r.id !== cloudId)]);
        saveRoom(cloudId, defaults);
        router.push(`/room?id=${cloudId}`);
        return;
      }
      // Cloud unavailable — fall through to local creation.
    }
    const room = createRoom(title, client, intention);
    router.push(`/room?id=${room.id}`);
  };

  const removeRoom = async (r: RoomIndex) => {
    if (!window.confirm(`Delete room "${r.title}"? This can't be undone.`)) return;
    if (isCloudRoomId(r.id)) await deleteRoomFromCloud(r.id);
    deleteRoomLocal(r.id);
    setRooms((prev) => prev.filter((x) => x.id !== r.id));
  };

  return (
    <main className="pagewrap">
      <h1 className="serif" style={{ fontSize: 36 }}>Your rooms</h1>
      <p style={{ color: "var(--muted)" }}>
        {session?.user?.email || user ? `Signed in as ${session?.user?.email || user} · ` : ""}
        {signedIn
          ? "Rooms sync to your account and this browser."
          : "Sessions are saved in this browser — sign in to sync rooms across devices."}
      </p>

      <form onSubmit={submit} className="card" style={{ maxWidth: 560, marginTop: 18 }}>
        <h2 className="serif" style={{ marginBottom: 14 }}>New constellation session</h2>
        <div className="field">
          <label htmlFor="t">Session title</label>
          <input id="t" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Family / Organisation / Decision…" />
        </div>
        <div className="field">
          <label htmlFor="c">Client (pseudonym welcome)</label>
          <input id="c" value={client} onChange={(e) => setClient(e.target.value)} placeholder="S." />
        </div>
        <div className="field">
          <label htmlFor="i">Intention</label>
          <input id="i" value={intention} onChange={(e) => setIntention(e.target.value)} placeholder="Find my place with Mum" />
        </div>
        <button className="primary" type="submit" style={{ width: "100%", padding: 12 }}>
          Enter a Constellation Session →
        </button>
        <p>
          <small>Preparation is free — the counted session begins when you press Start Session on the board.</small>
        </p>
      </form>

      <h2 className="serif" style={{ fontSize: 26, marginTop: 34 }}>Saved rooms</h2>
      {rooms.length === 0 ? (
        <p style={{ color: "var(--muted)" }}>
          None yet. <Link href="/room">Open the demo board →</Link>
        </p>
      ) : (
        <div className="card-list">
          {rooms.map((r) => (
            <div className="card" key={r.id}>
              <h3 className="serif">{r.title}</h3>
              <p style={{ color: "var(--muted)", margin: "6px 0" }}>
                {r.client ? `Client: ${r.client} · ` : ""}
                {r.intention ? `“${r.intention}”` : "No intention set"}
              </p>
              <p>
                <small>{new Date(r.updatedAt).toLocaleString()}</small>
              </p>
              <div className="row">
                <Link href={`/room?id=${r.id}`}>
                  <button className="primary" style={{ width: "100%" }}>Resume</button>
                </Link>
                <Link href={`/summary?id=${r.id}`}>
                  <button style={{ width: "100%" }}>Summary</button>
                </Link>
                <button
                  style={{ width: "100%", color: "#B3261E" }}
                  onClick={() => removeRoom(r)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
