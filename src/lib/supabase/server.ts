import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseSettings } from "./settings";

/** Acts as the signed-in visitor, so row level security applies. */
export async function visitorClient() {
  if (!supabaseSettings) return null;
  const jar = await cookies();
  return createServerClient(supabaseSettings.url, supabaseSettings.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options);
        } catch {
          // Pages can't set cookies. src/proxy.ts refreshes them instead.
        }
      },
    },
  });
}

/** Acts as the site itself and bypasses row level security. Only for counting usage. */
export function siteClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseSettings || !secret) return null;
  return createClient(supabaseSettings.url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
