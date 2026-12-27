/**
 * Checks the Supabase rules against a local copy of Supabase. Skipped unless these are set:
 *   npx supabase start
 *   SUPABASE_TEST_URL=... SUPABASE_TEST_PUBLISHABLE_KEY=... SUPABASE_TEST_SECRET_KEY=... npm test
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { startingBrief } from "@/lib/plan";

const url = process.env.SUPABASE_TEST_URL;
const publishable = process.env.SUPABASE_TEST_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_TEST_SECRET_KEY;
const options = { auth: { persistSession: false, autoRefreshToken: false } };

describe.skipIf(!url || !publishable || !secret)("database rules", () => {
  let site: SupabaseClient, visitor: SupabaseClient;
  let ann: { db: SupabaseClient; id: string }, bob: { db: SupabaseClient; id: string };
  const file = new Blob([new Uint8Array([255, 216, 255])], { type: "image/jpeg" });
  const row = (id: string) => ({ title: "Scandi living room", brief: startingBrief("living"), before_path: `${id}/a/before.jpg` });

  async function person() {
    const email = `${crypto.randomUUID()}@example.com`;
    const password = crypto.randomUUID();
    const { data, error } = await site.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    const db = createClient(url!, publishable!, options);
    const signedIn = await db.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw signedIn.error;
    return { db, id: data.user.id };
  }

  beforeAll(async () => {
    site = createClient(url!, secret!, options);
    visitor = createClient(url!, publishable!, options);
    [ann, bob] = await Promise.all([person(), person()]);
  });

  it("keeps saved rooms private to their owner", async () => {
    const saved = await ann.db.from("designs").insert(row(ann.id)).select("id").single();
    expect(saved.error).toBeNull();
    const id = saved.data!.id;
    expect((await bob.db.from("designs").select("id").eq("id", id)).data).toEqual([]);
    expect((await visitor.from("designs").select("id")).error).not.toBeNull();
    await bob.db.from("designs").delete().eq("id", id);
    expect((await ann.db.from("designs").select("id").eq("id", id)).data).toHaveLength(1);
    await ann.db.from("designs").delete().eq("id", id);
    expect((await ann.db.from("designs").select("id").eq("id", id)).data).toEqual([]);
  });

  it("won't save a room for someone else, or point at their pictures", async () => {
    expect((await bob.db.from("designs").insert({ ...row(bob.id), user_id: ann.id })).error).not.toBeNull();
    expect((await bob.db.from("designs").insert(row(ann.id))).error).not.toBeNull();
  });

  it("keeps pictures private to their owner", async () => {
    const path = `${ann.id}/x/${crypto.randomUUID()}.jpg`;
    expect((await ann.db.storage.from("rooms").upload(path, file)).error).toBeNull();
    expect((await ann.db.storage.from("rooms").download(path)).error).toBeNull();
    expect((await bob.db.storage.from("rooms").download(path)).error).not.toBeNull();
    expect((await visitor.storage.from("rooms").download(path)).error).not.toBeNull();
    expect((await fetch(`${url}/storage/v1/object/public/rooms/${path}`)).ok).toBe(false);
    expect((await bob.db.storage.from("rooms").upload(`${ann.id}/x/mine.jpg`, file)).error).not.toBeNull();
    await bob.db.storage.from("rooms").remove([path]);
    expect((await ann.db.storage.from("rooms").download(path)).error).toBeNull();
  });

  it("only takes JPEGs", async () => {
    const page = new Blob(["<script>"], { type: "text/html" });
    expect((await ann.db.storage.from("rooms").upload(`${ann.id}/x/page.html`, page, { contentType: "text/html" })).error).not.toBeNull();
  });

  it("counts redesigns on the server only, and stops at the limit", async () => {
    const take = (db: SupabaseClient, who: string, perHour = 3, perDay = 100_000) => db.rpc("take_design_slot", { p_visitor: who, p_per_hour: perHour, p_site_per_day: perDay });
    const who = crypto.randomUUID();
    const taken = await Promise.all(Array.from({ length: 6 }, () => take(site, who)));
    expect(taken.map((t) => t.error)).toEqual(Array(6).fill(null));
    expect(taken.filter((t) => t.data === true)).toHaveLength(3);
    expect((await take(site, crypto.randomUUID(), 3, 1)).data).toBe(false);
    expect((await take(ann.db, who)).error).not.toBeNull();
    expect((await take(visitor, who)).error).not.toBeNull();
    expect((await ann.db.from("design_usage").select("id")).error).not.toBeNull();
  });
});
