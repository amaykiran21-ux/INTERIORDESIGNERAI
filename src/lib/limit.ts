import "server-only";
import { createHmac } from "node:crypto";
import { siteClient } from "./supabase/server";

/**
 * Caps redesigns, because each one costs money. Supabase keeps the count when it is set up.
 * Without it, or if it can't be reached, a stricter-than-nothing count is kept in memory,
 * which is per server and resets on restart.
 */
const hour = 60 * 60 * 1000;
const seen = new Map<string, number[]>();

function allowInMemory(visitor: string, max: number, now = Date.now()): boolean {
  if (seen.size > 5000) {
    for (const [k, times] of seen) if (times.every((t) => now - t >= hour)) seen.delete(k);
  }
  const recent = (seen.get(visitor) ?? []).filter((t) => now - t < hour);
  if (recent.length >= max) return false;
  seen.set(visitor, [...recent, now]);
  return true;
}

const setting = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

export async function takeDesignSlot(address: string): Promise<boolean> {
  const perHour = setting("DESIGNS_PER_HOUR", 10);
  const site = siteClient();
  if (site) {
    const visitor = createHmac("sha256", process.env.SUPABASE_SECRET_KEY!).update(address).digest("hex");
    const { data, error } = await site.rpc("take_design_slot", { p_visitor: visitor, p_per_hour: perHour, p_site_per_day: setting("DESIGNS_PER_DAY", 100) });
    if (!error) return data === true;
    console.error("Usage count failed:", error.message);
  }
  return allowInMemory(address, perHour);
}
