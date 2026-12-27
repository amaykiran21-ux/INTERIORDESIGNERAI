import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/design/route";
import { startingBrief } from "@/lib/plan";
import { nearestRatio } from "@/lib/ratio";

const picture = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#999" } }).jpeg().toBuffer();

let visitor = 0;
async function send(options: { photo?: Buffer | null; brief?: unknown; code?: string; ip?: string } = {}) {
  const body = new FormData();
  const photo = options.photo === undefined ? await picture(800, 610) : options.photo;
  if (photo) body.set("photo", new Blob([new Uint8Array(photo)]), "room.jpg");
  body.set("brief", JSON.stringify(options.brief ?? startingBrief("living")));
  const res = await POST(
    new Request("http://site.test/api/design", {
      method: "POST",
      body,
      headers: { "x-forwarded-for": options.ip ?? `10.0.0.${visitor++}`, ...(options.code ? { "x-access-code": options.code } : {}) },
    }),
  );
  return { status: res.status, body: await res.json() };
}

const kept = { layoutKept: true, differences: [], missing: [] };
const moved = { layoutKept: false, differences: ["the window is wider"], missing: [] };

/** Stands in for Gemini: pictures for the image model, `checks` in turn for the checker. */
function gemini(checks: object[], made = true) {
  const calls: any[] = [];
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    calls.push(body);
    const content =
      body.response_format.type === "image"
        ? made
          ? [{ type: "image", mime_type: "image/jpeg", data: (await picture(1600, 1200)).toString("base64") }]
          : [{ type: "text", text: "I can't help with that." }]
        : [{ type: "text", text: JSON.stringify(checks.shift()) }];
    return Response.json({ status: "completed", steps: [{ type: "model_output", content }] });
  });
  return calls;
}

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("ACCESS_CODE", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/design", () => {
  it("returns a picture the same shape as the trimmed photo", async () => {
    const calls = gemini([kept]);
    const { status, body } = await send();
    expect(status).toBe(200);
    expect(body.check).toEqual(kept);
    const sent = await sharp(Buffer.from(calls[0].input[0].data, "base64")).metadata();
    const back = await sharp(Buffer.from(body.image.split(",")[1], "base64")).metadata();
    expect([back.width, back.height]).toEqual([sent.width, sent.height]);
    expect(calls[0].response_format.aspect_ratio).toBe("4:3");
    expect(calls.every((c) => c.store === false)).toBe(true);
    expect(calls[0].input[1].text).toContain("KIVIK");
  });

  it("strips location and camera data from the photo", async () => {
    const calls = gemini([kept]);
    const tagged = await sharp(await picture(800, 600)).withExif({ IFD0: { Make: "Phone" } }).jpeg().toBuffer();
    expect((await sharp(tagged).metadata()).exif).toBeDefined();
    await send({ photo: tagged });
    expect((await sharp(Buffer.from(calls[0].input[0].data, "base64")).metadata()).exif).toBeUndefined();
  });

  it("tries once more when the layout moved, and says what went wrong", async () => {
    const calls = gemini([moved, kept]);
    const { body } = await send();
    expect(body.check.layoutKept).toBe(true);
    expect(calls).toHaveLength(4);
    expect(calls[2].input[1].text).toContain("the window is wider");
  });

  it("reports a layout that is still wrong after the second try", async () => {
    const calls = gemini([moved, moved]);
    const { status, body } = await send();
    expect(status).toBe(200);
    expect(body.check).toEqual(moved);
    expect(calls).toHaveLength(4);
  });

  it("explains a refusal", async () => {
    gemini([], false);
    expect((await send()).status).toBe(422);
  });

  it("turns Gemini errors into plain messages without leaking detail", async () => {
    vi.stubGlobal("fetch", async () => new Response("secret detail", { status: 429 }));
    const { status, body } = await send();
    expect(status).toBe(503);
    expect(body.error).not.toContain("secret");
  });

  it("refuses bad input before spending anything", async () => {
    const calls = gemini([]);
    expect((await send({ photo: null })).status).toBe(400);
    expect((await send({ photo: Buffer.from("not a picture") })).status).toBe(400);
    expect((await send({ brief: { room: "garage" } })).status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("needs a key, and the access code when one is set", async () => {
    gemini([kept]);
    vi.stubEnv("ACCESS_CODE", "naïve room");
    expect((await send()).status).toBe(401);
    expect((await send({ code: "wrong" })).status).toBe(401);
    expect((await send({ code: encodeURIComponent("naïve room") })).status).toBe(200);
    vi.stubEnv("GEMINI_API_KEY", "");
    expect((await send()).status).toBe(503);
  });

  it("limits designs per visitor", async () => {
    vi.stubEnv("DESIGNS_PER_HOUR", "1");
    gemini([kept, kept]);
    expect((await send({ ip: "9.9.9.9" })).status).toBe(200);
    expect((await send({ ip: "9.9.9.9" })).status).toBe(429);
    expect((await send({ ip: "9.9.9.8" })).status).toBe(200);
  });
});

it("finds the nearest picture shape", () => {
  expect(nearestRatio(4032, 3024)).toBe("4:3");
  expect(nearestRatio(3024, 4032)).toBe("3:4");
  expect(nearestRatio(1920, 1080)).toBe("16:9");
  expect(nearestRatio(1000, 1010)).toBe("1:1");
});
