import { createBrowserClient } from "@supabase/ssr";
import { supabaseSettings } from "./settings";

export function browserClient() {
  if (!supabaseSettings) throw new Error("Supabase isn't set up");
  return createBrowserClient(supabaseSettings.url, supabaseSettings.key);
}
