import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Studio, type Opened } from "@/components/Studio";
import { parseBrief } from "@/lib/plan";
import { visitorClient } from "@/lib/supabase/server";
import { accountsOn, bucket, type SavedDesign } from "@/lib/supabase/settings";

export const metadata: Metadata = { title: "Design a room | Interior Designer AI" };

// Read the settings on each request, so adding a key doesn't need a rebuild.
export const dynamic = "force-dynamic";

async function open(id: string): Promise<Opened | null> {
  const supabase = await visitorClient();
  if (!supabase || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabase.from("designs").select("id,title,brief,before_path,after_path,layout_check,created_at").eq("id", id).maybeSingle();
  const design = data as SavedDesign | null;
  const brief = design && parseBrief(design.brief);
  if (!brief) return null;
  const link = async (path: string | null) => (path ? ((await supabase.storage.from(bucket).createSignedUrl(path, 6 * 3600)).data?.signedUrl ?? null) : null);
  const [before, after] = await Promise.all([link(design.before_path), link(design.after_path)]);
  return { brief, before, after, check: design.layout_check };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const { room } = await searchParams;
  const opened = room ? await open(room) : null;
  if (room && !opened) notFound();
  return (
    <Studio
      key={room ?? "new"}
      connected={Boolean(process.env.GEMINI_API_KEY)}
      needsCode={Boolean(process.env.ACCESS_CODE)}
      canSave={accountsOn}
      opened={opened}
    />
  );
}
