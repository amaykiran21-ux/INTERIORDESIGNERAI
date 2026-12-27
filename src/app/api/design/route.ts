import { timingSafeEqual } from "node:crypto";
import sharp from "sharp";
import { askAboutPhotos, editPhoto, GeminiError, type Picture } from "@/lib/gemini";
import { takeDesignSlot } from "@/lib/limit";
import { parseBrief, type Brief } from "@/lib/plan";
import { checkPrompt, checkSchema, designPrompt } from "@/lib/prompt";
import { cropTo, nearestRatio } from "@/lib/ratio";

export const runtime = "nodejs";
export const maxDuration = 300;

const maxBytes = 4 * 1024 * 1024;

export interface LayoutCheck {
  layoutKept: boolean;
  differences: string[];
  missing: string[];
}

export interface DesignResponse {
  image: string;
  /** Null when the check itself could not run. */
  check: LayoutCheck | null;
}

const problem = (status: number, message: string) => Response.json({ error: message }, { status });

/** The browser URL-encodes the code, because headers can't carry every character. */
function codeMatches(given: string | null, wanted: string): boolean {
  const a = Buffer.from(given ?? "");
  const b = Buffer.from(encodeURIComponent(wanted));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Re-encodes the upload: proves it is a picture, drops location data, and trims it to a shape the model can return. */
async function preparePhoto(bytes: ArrayBuffer) {
  const upright = await sharp(bytes, { limitInputPixels: 50_000_000 }).rotate().toBuffer({ resolveWithObject: true });
  const ratio = nearestRatio(upright.info.width, upright.info.height);
  const out = await sharp(upright.data)
    .extract(cropTo(upright.info.width, upright.info.height, ratio))
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 88 })
    .toBuffer({ resolveWithObject: true });
  return { ratio, width: out.info.width, height: out.info.height, picture: { mime: "image/jpeg", data: out.data.toString("base64") } satisfies Picture };
}

async function checkLayout(before: Picture, after: Picture, brief: Brief, signal: AbortSignal): Promise<LayoutCheck | null> {
  try {
    const r = (await askAboutPhotos([before, after], checkPrompt(brief), checkSchema, signal)) as Partial<LayoutCheck>;
    if (typeof r.layoutKept !== "boolean") return null;
    const words = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string").slice(0, 8) : []);
    return { layoutKept: r.layoutKept, differences: words(r.differences), missing: words(r.missing) };
  } catch (e) {
    console.error("Layout check failed:", e instanceof Error ? e.message : e);
    return null;
  }
}

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) return problem(503, "The image AI isn't connected yet. The price estimate still works.");

  const wanted = process.env.ACCESS_CODE;
  if (wanted && !codeMatches(request.headers.get("x-access-code"), wanted)) return problem(401, "That access code isn't right.");

  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return problem(413, "That photo is too large. Try one under 4 MB.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return problem(400, "The upload didn't arrive in one piece. Please try again.");
  }
  const file = form.get("photo");
  let brief: Brief | null = null;
  try {
    brief = parseBrief(JSON.parse(String(form.get("brief"))));
  } catch {
    /* handled below */
  }
  if (!(file instanceof File) || file.size === 0) return problem(400, "Add a photo of your room first.");
  if (file.size > maxBytes) return problem(413, "That photo is too large. Try one under 4 MB.");
  if (!brief) return problem(400, "Something in the room details isn't right. Check the sizes and try again.");

  let photo: Awaited<ReturnType<typeof preparePhoto>>;
  try {
    photo = await preparePhoto(await file.arrayBuffer());
  } catch {
    return problem(400, "We couldn't read that picture. Use a JPG, PNG or WebP photo.");
  }

  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!(await takeDesignSlot(visitor))) return problem(429, "You've reached the limit on redesigns for now. Please try again later.");

  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(280_000)]);
  try {
    let made = await editPhoto(photo.picture, designPrompt(brief), photo.ratio, signal);
    let check = await checkLayout(photo.picture, made, brief, signal);

    // One more try when the room's structure moved. Keep the first picture unless the second is known to be better.
    if (check && !check.layoutKept) {
      try {
        const second = await editPhoto(photo.picture, designPrompt(brief, check.differences), photo.ratio, signal);
        const secondCheck = await checkLayout(photo.picture, second, brief, signal);
        if (secondCheck && (secondCheck.layoutKept || secondCheck.differences.length < check.differences.length)) {
          made = second;
          check = secondCheck;
        }
      } catch (e) {
        console.error("Second attempt failed:", e instanceof Error ? e.message : e);
      }
    }

    const jpeg = await sharp(Buffer.from(made.data, "base64"))
      .resize(photo.width, photo.height, { fit: "cover" })
      .jpeg({ quality: 86 })
      .toBuffer();
    return Response.json({ image: `data:image/jpeg;base64,${jpeg.toString("base64")}`, check } satisfies DesignResponse);
  } catch (e) {
    console.error("Design failed:", e instanceof Error ? e.message : e);
    const kind = e instanceof GeminiError ? e.kind : "failed";
    if (kind === "busy") return problem(503, "The image AI is busy right now. Wait a minute and try again.");
    if (kind === "refused") return problem(422, "The image AI wouldn't redesign this photo. Try a different photo, or shorten your notes.");
    if (kind === "setup") return problem(502, "The image AI rejected our request. The site owner needs to check its settings.");
    return problem(502, "The redesign didn't finish. Please try again.");
  }
}
