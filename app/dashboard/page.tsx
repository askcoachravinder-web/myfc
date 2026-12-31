"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createRoom,
  createRoomInCloud,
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
  const { data: session, isPending } = useSession();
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
      const defaults = { reps: [], snaps: [], moves: 0, sessNotes: "", skin: "linen" };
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
    <main className="pagewrap dash">
      <h1>Your rooms</h1>
      <p className="lead">
        {session?.user?.email || user ? `Signed in as ${session?.user?.email || user}. ` : ""}
        {isPending
          ? "Checking your sign-in…"
          : signedIn
          ? "Rooms sync to your account and this browser."
          : "Sessions are saved in this browser. Sign in to sync rooms across devices."}
      </p>

      <div className="dashgrid">
        <form onSubmit={submit} className="card">
          <h2>New constellation session</h2>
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
          <button className="primary" type="submit">Enter a Constellation Session</button>
          <p>
            <small>Preparation is free. The counted session begins when you press Start session on the board.</small>
          </p>
        </form>

        <section aria-labelledby="saved">
          <h2 id="saved">Saved rooms</h2>
          {rooms.length === 0 ? (
            <div className="card empty">
              <b>No rooms yet</b>
              Start your first session, or <Link href="/room">open the demo board</Link>.
            </div>
          ) : (
            <ul className="rooms">
              {rooms.map((r) => (
                <li className="card" key={r.id}>
                  <div>
                    <h3>{r.title}</h3>
                    <p>
                      {r.client ? `Client: ${r.client} · ` : ""}
                      {r.intention ? `“${r.intention}”` : "No intention set"}
                    </p>
                    <p><small>{new Date(r.updatedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</small></p>
                  </div>
                  <div className="acts">
                    <Link className="btn primary" href={`/room?id=${r.id}`} aria-label={`Resume ${r.title}`}>Resume</Link>
                    <Link className="btn" href={`/summary?id=${r.id}`} aria-label={`Summary of ${r.title}`}>Summary</Link>
                    <button className="danger" onClick={() => removeRoom(r)} aria-label={`Delete ${r.title}`}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
