"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DesignResponse, LayoutCheck } from "@/app/api/design/route";
import { estimate } from "@/lib/estimate";
import { chooseFor, getRoom, limits, rooms, startingBrief, styles, tiers, type Brief, type Choice, type RoomType, type Size } from "@/lib/plan";
import { cropTo, nearestRatio } from "@/lib/ratio";
import { sample, sampleBrief } from "@/lib/sample";
import { browserClient } from "@/lib/supabase/browser";
import { bucket } from "@/lib/supabase/settings";
import { BeforeAfter } from "./BeforeAfter";
import { Schedule } from "./Schedule";
import { SignIn } from "./SignIn";

/** A saved room, reopened. The links to its pictures expire. */
export interface Opened {
  brief: Brief;
  before: string | null;
  after: string | null;
  check: LayoutCheck | null;
}

interface Props {
  connected: boolean;
  needsCode: boolean;
  canSave: boolean;
  opened: Opened | null;
}

interface Photo {
  url: string;
  blob: Blob | null;
  width: number;
  height: number;
  sample: boolean;
}

interface Design {
  image: string;
  check: LayoutCheck | null;
  /** The brief it was made from, to notice when the plan has moved on. */
  madeFrom: string;
  rendered: boolean;
}

/** Shrinks the photo and trims it to a shape the image model can return. */
async function readPhoto(file: Blob): Promise<Photo> {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  const crop = cropTo(picture.width, picture.height, nearestRatio(picture.width, picture.height));
  const scale = Math.min(1, 1600 / Math.max(crop.width, crop.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(crop.width * scale);
  canvas.height = Math.round(crop.height * scale);
  canvas.getContext("2d")!.drawImage(picture, crop.left, crop.top, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
  picture.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.88));
  if (!blob) throw new Error("Could not read the photo");
  return { url: URL.createObjectURL(blob), blob, width: canvas.width, height: canvas.height, sample: false };
}

const keyOf = (b: Brief) => JSON.stringify([b.room, b.size, b.style, b.choices, b.notes]);

/** Uploads the pictures and the plan. Returns false when nobody is signed in. */
async function save(brief: Brief, photo: Photo | null, design: Design | null): Promise<boolean> {
  const supabase = browserClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  const id = crypto.randomUUID();
  const store = async (url: string, name: string) => {
    const file = await (await fetch(url)).blob();
    const path = `${data.user.id}/${id}/${name}.jpg`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: "image/jpeg" });
    if (error) throw error;
    return path;
  };
  const before = photo && (await store(photo.url, "before"));
  const after = design && (await store(design.image, "after"));
  const style = styles.find((s) => s.id === brief.style)!;
  const { error } = await supabase.from("designs").insert({
    id,
    title: `${style.name} ${getRoom(brief.room)!.name.toLowerCase()}`,
    brief,
    before_path: before,
    after_path: after,
    layout_check: design?.check ?? null,
  });
  if (error) {
    // Don't leave pictures behind that no saved room points to.
    await supabase.storage.from(bucket).remove([before, after].filter((p) => p !== null));
    throw error;
  }
  return true;
}

export function Studio({ connected, needsCode, canSave, opened }: Props) {
  const [brief, setBrief] = useState<Brief>(() => opened?.brief ?? startingBrief("living"));
  const [saving, setSaving] = useState<"no" | "saving" | "signin" | "saved">("no");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [design, setDesign] = useState<Design | null>(null);
  const [diy, setDiy] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const running = useRef<AbortController | null>(null);

  const room = getRoom(brief.room)!;
  const costs = useMemo(() => estimate(brief, { diy }), [brief, diy]);
  const outOfDate = design !== null && design.madeFrom !== keyOf(brief);

  useEffect(() => () => running.current?.abort(), []);

  useEffect(() => {
    if (!opened?.before) return;
    let gone = false;
    const url = opened.before;
    const picture = new Image();
    picture.onload = () => {
      if (gone) return;
      setPhoto({ url, blob: null, width: picture.naturalWidth, height: picture.naturalHeight, sample: false });
      if (opened.after) setDesign({ image: opened.after, check: opened.check, madeFrom: keyOf(opened.brief), rendered: false });
    };
    picture.onerror = () => !gone && setError("We couldn't load the pictures for this room.");
    picture.src = url;
    return () => {
      gone = true;
    };
  }, [opened]);

  // Anything new on screen hasn't been saved yet.
  useEffect(() => setSaving((s) => (s === "saved" ? "no" : s)), [brief, photo, design]);

  function show(next: Photo, made: Design | null) {
    running.current?.abort();
    if (photo && !photo.sample) URL.revokeObjectURL(photo.url);
    setPhoto(next);
    setDesign(made);
    setError("");
  }

  async function take(file: File | undefined) {
    if (!file) return;
    try {
      show(await readPhoto(file), null);
    } catch {
      setError("We couldn't read that picture. Use a JPG, PNG or WebP photo.");
    }
  }

  function takeSample() {
    setBrief(sampleBrief);
    show(
      { url: sample.before, blob: null, width: sample.width, height: sample.height, sample: true },
      { image: sample.after, check: null, madeFrom: keyOf(sampleBrief), rendered: true },
    );
  }

  function restyle(style: Brief["style"], tier: Brief["tier"]) {
    setBrief((b) => ({
      ...b,
      style,
      tier,
      choices: b.choices.map((c) => ({ ...chooseFor(room.features.find((f) => f.id === c.feature)!, style, tier), count: c.count })),
    }));
  }

  function toggle(id: string) {
    setBrief((b) => {
      const on = new Map(b.choices.map((c) => [c.feature, c]));
      if (!on.delete(id)) on.set(id, chooseFor(room.features.find((f) => f.id === id)!, b.style, b.tier));
      return { ...b, choices: room.features.flatMap((f) => on.get(f.id) ?? []) };
    });
  }

  const change = (next: Choice) => setBrief((b) => ({ ...b, choices: b.choices.map((c) => (c.feature === next.feature ? next : c)) }));

  async function create() {
    if (!photo) return;
    const stop = new AbortController();
    running.current = stop;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.set("photo", photo.blob ?? (await (await fetch(photo.url)).blob()), "room.jpg");
      body.set("brief", JSON.stringify(brief));
      const res = await fetch("/api/design", { method: "POST", body, headers: code ? { "x-access-code": encodeURIComponent(code) } : {}, signal: stop.signal });
      const reply = (await res.json().catch(() => ({}))) as Partial<DesignResponse> & { error?: string };
      if (!res.ok || !reply.image) throw new Error(reply.error ?? "The redesign didn't finish. Please try again.");
      setDesign({ image: reply.image, check: reply.check ?? null, madeFrom: keyOf(brief), rendered: false });
    } catch (e) {
      if (!stop.signal.aborted) setError(e instanceof TypeError ? "We couldn't reach the site. Check your connection and try again." : (e as Error).message);
    } finally {
      if (running.current === stop) {
        running.current = null;
        setBusy(false);
      }
    }
  }

  async function keep() {
    setSaving("saving");
    setError("");
    try {
      setSaving((await save(brief, photo, design)) ? "saved" : "signin");
    } catch (e) {
      console.error(e);
      setError("We couldn't save this room. Please try again.");
      setSaving("no");
    }
  }

  const blocked = !connected ? "The image AI isn't connected to this site yet. You can still plan and price your room." : null;

  return (
    <main className="studio">
      <section className="stage" aria-label="Your room">
        <input
          ref={picker}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden-input"
          aria-label="Photo of your room"
          tabIndex={-1}
          onChange={(e) => {
            void take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {!photo ? (
          <div
            className={`drop${dragging ? " dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void take(e.dataTransfer.files[0]);
            }}
          >
            <h1>Add a photo of your room</h1>
            <p>Stand in a corner or doorway and get as much of the room in as you can. Daylight works best.</p>
            <div className="actions">
              <button className="primary" onClick={() => picker.current?.click()}>
                Choose a photo
              </button>
              <button onClick={takeSample}>Use the sample room</button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="visually-hidden">Design your room</h1>
            {design ? (
              <BeforeAfter key={design.image.slice(-60)} before={photo.url} after={design.image} width={photo.width} height={photo.height} start={35} />
            ) : (
              <img className="photo" src={photo.url} alt="Your room" width={photo.width} height={photo.height} />
            )}
            <div className="under">
              <div aria-live="polite">
                {busy && <p>Redesigning your room and checking the layout. This can take a couple of minutes.</p>}
                {!busy && design && outOfDate && <p>You&rsquo;ve changed the plan since this picture was made.</p>}
                {!busy && design?.rendered && !outOfDate && <p>This sample is a 3D render, made to show how a design looks.</p>}
                {!busy && design && !design.rendered && !outOfDate && <CheckNote check={design.check} />}
              </div>
              <div className="actions">
                {design && !design.rendered && (
                  <a className="button" href={design.image.startsWith("data:") ? design.image : `${design.image}&download=room-redesign.jpg`} download="room-redesign.jpg">
                    Save picture
                  </a>
                )}
                <button onClick={() => picker.current?.click()} disabled={busy}>
                  {photo.sample ? "Use my own photo" : "Change photo"}
                </button>
              </div>
            </div>
          </>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>

      <section className="brief" aria-label="Your plan">
        <h2>Room</h2>
        <div className="field">
          <label htmlFor="room">Type</label>
          <select
            id="room"
            value={brief.room}
            onChange={(e) => setBrief((b) => ({ ...startingBrief(e.target.value as RoomType, b.style, b.tier), notes: b.notes }))}
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sizes">
          {(["width", "length", "height"] as const).map((side) => (
            <SizeField key={`${brief.room}-${side}`} side={side} value={brief.size[side]} onChange={(n) => setBrief((b) => ({ ...b, size: { ...b.size, [side]: n } }))} />
          ))}
        </div>

        <fieldset>
          <legend>Style</legend>
          {styles.map((s) => (
            <label key={s.id} className="style">
              <input type="radio" name="style" checked={brief.style === s.id} onChange={() => restyle(s.id, brief.tier)} />
              <span>
                {s.name}
                <span className="quiet">{s.description}</span>
              </span>
              <span className="colours" aria-hidden="true">
                {s.colours.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
            </label>
          ))}
        </fieldset>

        <fieldset className="budget">
          <legend>Budget</legend>
          {tiers.map((t) => (
            <label key={t.id}>
              <input type="radio" name="tier" checked={brief.tier === t.id} onChange={() => restyle(brief.style, t.id)} />
              <span>{t.name}</span>
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend>What to change</legend>
          {room.features.map((f) => (
            <label key={f.id} className="check">
              <input type="checkbox" checked={brief.choices.some((c) => c.feature === f.id)} onChange={() => toggle(f.id)} />
              {f.name}
            </label>
          ))}
        </fieldset>

        <div className="field">
          <label htmlFor="notes">Anything else</label>
          <textarea
            id="notes"
            rows={3}
            maxLength={limits.notes}
            value={brief.notes}
            onChange={(e) => setBrief((b) => ({ ...b, notes: e.target.value }))}
            placeholder="Keep my piano. We have a dog."
          />
          <p className="quiet small">Notes shape the picture, not the price.</p>
        </div>

        {connected && needsCode && (
          <div className="field">
            <label htmlFor="code">Access code</label>
            <input id="code" type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
        )}
        <button className="primary wide" onClick={() => void create()} disabled={busy || !photo || !connected || brief.choices.length === 0}>
          {busy ? "Working on it" : design && !design.rendered ? "Redesign again" : "Redesign my room"}
        </button>
        <p className="quiet small">
          {blocked ?? (!photo ? "Add a photo first. " : "")}
          {!blocked && "Your photo is sent to Google's Gemini AI to make the picture. This site only keeps it if you save the room."}
        </p>
      </section>

      <section className="schedule" aria-label="Price estimate">
        <div className="schedule-head">
          <h2>What it costs</h2>
          <div className="actions">
            {canSave && (
              <button onClick={() => void keep()} disabled={busy || saving === "saving" || saving === "saved" || brief.choices.length === 0}>
                {saving === "saving" ? "Saving" : saving === "saved" ? "Saved" : "Save this room"}
              </button>
            )}
            <button onClick={() => window.print()}>Print or save as PDF</button>
          </div>
        </div>
        {saving === "saved" && (
          <p className="notice" role="status">
            Saved. <Link href="/designs">See your rooms</Link>
          </p>
        )}
        {saving === "signin" && (
          <div className="notice">
            <p>Sign in to save this room. Your work stays on this page.</p>
            <SignIn note="Then come back to this tab and press Save this room again." />
          </div>
        )}
        <Schedule estimate={costs} choices={brief.choices} diy={diy} onDiy={setDiy} onChange={change} />
      </section>
    </main>
  );
}

function CheckNote({ check }: { check: LayoutCheck | null }) {
  if (!check) return <p>We couldn&rsquo;t check the layout of this one. Compare the walls, windows and doors yourself before relying on it.</p>;
  return (
    <>
      <p>
        {check.layoutKept
          ? "An automatic check found the walls, windows and doors match your photo."
          : `The layout isn't an exact match${check.differences.length ? `: ${check.differences.join("; ")}` : ""}. Try again for a closer one.`}
      </p>
      {check.missing.length > 0 && <p className="quiet">Not visible in the picture: {check.missing.join(", ")}.</p>}
    </>
  );
}

/** Lets someone clear and retype a number without the estimate jumping about. */
function SizeField({ side, value, onChange }: { side: keyof Size; value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  const [lo, hi] = limits[side];
  const n = Number(text);
  const ok = text.trim() !== "" && n >= lo && n <= hi;
  useEffect(() => {
    setText((t) => (Number(t) === value ? t : String(value)));
  }, [value]);
  return (
    <div className="field">
      <label htmlFor={side}>{side === "width" ? "Width, m" : side === "length" ? "Length, m" : "Height, m"}</label>
      <input
        id={side}
        inputMode="decimal"
        value={text}
        aria-invalid={!ok}
        aria-describedby={ok ? undefined : `${side}-hint`}
        onChange={(e) => {
          const next = e.target.value.replace(",", ".");
          setText(next);
          const m = Number(next);
          if (next.trim() !== "" && m >= lo && m <= hi) onChange(m);
        }}
        onBlur={() => !ok && setText(String(value))}
      />
      {!ok && (
        <p id={`${side}-hint`} className="small">
          {lo} to {hi}
        </p>
      )}
    </div>
  );
}
