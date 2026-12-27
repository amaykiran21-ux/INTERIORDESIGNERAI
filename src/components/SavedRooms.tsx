"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { bucket } from "@/lib/supabase/settings";

export interface SavedRoom {
  id: string;
  title: string;
  saved: string;
  picture: string | null;
  total: string | null;
  paths: string[];
}

export function SavedRooms({ rooms }: { rooms: SavedRoom[] }) {
  const router = useRouter();
  const [asking, setAsking] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function remove(room: SavedRoom) {
    setError("");
    const supabase = browserClient();
    // Pictures first: if that fails, the room is still listed and can be deleted again.
    const files = room.paths.length ? await supabase.storage.from(bucket).remove(room.paths) : { error: null };
    const row = files.error ? files : await supabase.from("designs").delete().eq("id", room.id);
    if (row.error) setError("We couldn't delete that room. Please try again.");
    setAsking(null);
    router.refresh();
  }

  async function signOut() {
    await browserClient().auth.signOut({ scope: "local" });
    router.refresh();
  }

  return (
    <>
      <div className="schedule-head">
        <h1>Saved rooms</h1>
        <button onClick={() => void signOut()}>Sign out</button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {rooms.length === 0 ? (
        <p>
          Nothing saved yet. <Link href="/studio">Design a room</Link> and press Save.
        </p>
      ) : (
        <ul className="rooms">
          {rooms.map((r) => (
            <li key={r.id}>
              <Link href={`/studio?room=${r.id}`} tabIndex={-1} aria-hidden="true">
                {r.picture ? <img src={r.picture} alt="" /> : <span className="no-picture">No photo</span>}
              </Link>
              <div>
                <h2>
                  <Link href={`/studio?room=${r.id}`}>{r.title}</Link>
                </h2>
                <p className="quiet">
                  {r.total && `${r.total}. `}Saved {r.saved}
                </p>
                {asking === r.id ? (
                  <div className="actions">
                    <button className="primary" onClick={() => void remove(r)}>
                      Delete for good
                    </button>
                    <button onClick={() => setAsking(null)}>Keep it</button>
                  </div>
                ) : (
                  <button onClick={() => setAsking(r.id)} aria-label={`Delete ${r.title}`}>
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
