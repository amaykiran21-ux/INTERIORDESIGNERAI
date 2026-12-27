/** Public settings: safe in the browser, because row level security guards the data. */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Null when Supabase isn't set up. The site then runs without accounts or saved rooms. */
export const supabaseSettings = url && key ? { url, key } : null;
export const accountsOn = supabaseSettings !== null;
export const bucket = "rooms";

/** A row of the `designs` table. */
export interface SavedDesign {
  id: string;
  title: string;
  brief: unknown;
  before_path: string | null;
  after_path: string | null;
  layout_check: { layoutKept: boolean; differences: string[]; missing: string[] } | null;
  created_at: string;
}
