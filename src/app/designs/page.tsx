import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SavedRooms, type SavedRoom } from "@/components/SavedRooms";
import { SignIn } from "@/components/SignIn";
import { estimate, roughly } from "@/lib/estimate";
import { parseBrief } from "@/lib/plan";
import { visitorClient } from "@/lib/supabase/server";
import { bucket, type SavedDesign } from "@/lib/supabase/settings";

export const metadata: Metadata = { title: "Saved rooms | Interior Designer AI" };

export default async function Page({ searchParams }: { searchParams: Promise<{ signin?: string }> }) {
  const supabase = await visitorClient();
  if (!supabase) notFound();
  const { data: auth } = await supabase.auth.getClaims();

  if (!auth?.claims) {
    const { signin } = await searchParams;
    return (
      <main className="designs">
        <h1>Saved rooms</h1>
        <p>Sign in to keep your rooms and come back to them. There&rsquo;s no password: we email you a link.</p>
        {signin === "failed" && (
          <p className="error" role="alert">
            That link didn&rsquo;t work. It may have expired, or been opened in a different browser. Ask for a new one below.
          </p>
        )}
        <SignIn />
      </main>
    );
  }

  const { data, error } = await supabase.from("designs").select("id,title,brief,before_path,after_path,layout_check,created_at").order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error(`Could not list saved rooms: ${error.message}`);
  const designs = data as SavedDesign[];

  const covers = designs.flatMap((d) => d.after_path ?? d.before_path ?? []);
  const { data: links } = covers.length ? await supabase.storage.from(bucket).createSignedUrls(covers, 3600) : { data: [] };
  const linkTo = new Map(links?.map((l) => [l.path, l.signedUrl]));

  const rooms: SavedRoom[] = designs.map((d) => {
    const brief = parseBrief(d.brief);
    const total = brief && estimate(brief).total;
    return {
      id: d.id,
      title: d.title,
      saved: new Date(d.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" }),
      picture: linkTo.get(d.after_path ?? d.before_path ?? "") ?? null,
      total: total ? `${roughly(total.low)} to ${roughly(total.high)}` : null,
      paths: [d.before_path, d.after_path].filter((p) => p !== null),
    };
  });
  return (
    <main className="designs">
      <SavedRooms rooms={rooms} />
    </main>
  );
}
