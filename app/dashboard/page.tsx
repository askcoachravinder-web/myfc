"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createRoom, listRooms, type RoomIndex } from "@/lib/store";

export default function DashboardPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<RoomIndex[]>([]);
  const [title, setTitle] = useState("Family");
  const [client, setClient] = useState("");
  const [intention, setIntention] = useState("");
  const [user, setUser] = useState<string>("");

  useEffect(() => {
    setRooms(listRooms());
    try {
      setUser(JSON.parse(localStorage.getItem("myfc:user") || "null")?.email || "");
    } catch {
      setUser("");
    }
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const room = createRoom(title, client, intention);
    router.push(`/room?id=${room.id}`);
  };

  return (
    <main className="pagewrap">
      <h1 className="serif" style={{ fontSize: 36 }}>Your rooms</h1>
      <p style={{ color: "var(--muted)" }}>
        {user ? `Signed in as ${user} · ` : ""}
        Sessions are saved in this browser in the MVP build — accounts and cloud sync come with the database phase.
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
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
