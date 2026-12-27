import "server-only";

/**
 * A small client for Google's Gemini Interactions API.
 * Docs: https://ai.google.dev/gemini-api/docs/image-generation
 */
const endpoint = "https://generativelanguage.googleapis.com/v1beta/interactions";

export interface Picture {
  mime: string;
  /** Base64 */
  data: string;
}

export class GeminiError extends Error {
  constructor(
    public kind: "busy" | "refused" | "setup" | "failed",
    message: string,
  ) {
    super(message);
  }
}

type Block = { type?: string; text?: string; data?: string; mime_type?: string };
type Reply = { steps?: { type?: string; content?: Block[] }[] };

async function call(body: object, signal: AbortSignal): Promise<Block[]> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError("setup", "GEMINI_API_KEY is not set");
  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      // store: false asks Google not to keep the photo for later retrieval.
      body: JSON.stringify({ ...body, store: false }),
      signal,
    });
  } catch (e) {
    throw new GeminiError("failed", `Could not reach Gemini: ${e instanceof Error ? e.message : e}`);
  }
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 500);
    const kind = res.status === 429 || res.status === 503 ? "busy" : [400, 401, 403, 404].includes(res.status) ? "setup" : "failed";
    throw new GeminiError(kind, `Gemini answered ${res.status}: ${detail}`);
  }
  const reply = (await res.json()) as Reply;
  return (reply.steps ?? []).filter((s) => s.type === "model_output").flatMap((s) => s.content ?? []);
}

const image = (p: Picture) => ({ type: "image", mime_type: p.mime, data: p.data });

export async function editPhoto(photo: Picture, prompt: string, ratio: string, signal: AbortSignal): Promise<Picture> {
  const blocks = await call(
    {
      model: process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1",
      input: [image(photo), { type: "text", text: prompt }],
      response_format: { type: "image", mime_type: "image/jpeg", aspect_ratio: ratio, image_size: "2K" },
    },
    signal,
  );
  const made = blocks.filter((b) => b.type === "image" && b.data).at(-1);
  if (!made) throw new GeminiError("refused", "Gemini returned no picture");
  return { mime: made.mime_type ?? "image/jpeg", data: made.data! };
}

export async function askAboutPhotos(photos: Picture[], prompt: string, schema: object, signal: AbortSignal): Promise<unknown> {
  const blocks = await call(
    {
      model: process.env.GEMINI_CHECK_MODEL || "gemini-3.8-flash",
      input: [...photos.map(image), { type: "text", text: prompt }],
      response_format: { type: "text", mime_type: "application/json", schema },
    },
    signal,
  );
  return JSON.parse(blocks.filter((b) => b.type === "text").map((b) => b.text ?? "").join(""));
}
