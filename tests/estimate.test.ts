import { describe, expect, it } from "vitest";
import { products } from "@/lib/catalogue";
import { areas, estimate } from "@/lib/estimate";
import { bestProduct, parseBrief, rooms, startingBrief, styles, tiers, type Brief } from "@/lib/plan";
import { sampleBrief, samplePoints } from "@/lib/sample";

const brief = (b: Partial<Brief>): Brief => ({ ...startingBrief("living"), size: { width: 4, length: 5, height: 2.4 }, ...b });
const one = (feature: string, product: string, count = 1) => [{ feature, product, count }];

describe("quantities", () => {
  it("measures the room", () => {
    const a = areas({ width: 4, length: 5, height: 2.4 });
    expect(a.floor).toBe(20);
    expect(a.walls).toBeCloseTo(18 * 2.4 * 0.85); // 36.72
    expect(a.run).toBe(5);
  });

  it("buys whole tins for two coats", () => {
    // 36.72 m² x 2 coats / (5 L x 13 m²) = 1.13, so 2 tins at £40, plus 10% sundries
    const e = estimate(brief({ choices: one("paint", "paint-tranquil-dawn") }));
    expect(e.materials[0]).toMatchObject({ units: 2, cost: 80 });
    expect(e.materialsTotal).toBeCloseTo(88);
    expect(e.labour[0]!.cost.low).toBeCloseTo(367.2);
    expect(e.labour[0]!.cost.high).toBeCloseTo(36.72 * 20 * 1.2);
  });

  it("buys whole packs of flooring with 10% waste", () => {
    // 22 m² / 1.92 = 11.46, so 12 packs
    const e = estimate(brief({ choices: one("floor", "floor-richmond-herringbone") }));
    expect(e.materials[0]!.units).toBe(12);
    expect(e.materials[0]!.cost).toBeCloseTo(12 * 79.86);
  });

  it("doesn't buy an extra pack because of floating point error", () => {
    const e = estimate(brief({ size: { width: 2.5, length: 5, height: 2.4 }, choices: one("floor", "floor-lvt-herringbone") }));
    expect(e.materials[0]!.units).toBe(11); // 12.5 x 1.1 / 1.25 is exactly 11
  });

  it("splits a bathroom's walls between tiles and paint", () => {
    const b = { ...startingBrief("bathroom"), choices: [...one("wallTiles", "wtile-metro-white"), ...one("paint", "paint-tranquil-dawn")] };
    const half = areas(b.size).walls / 2;
    const e = estimate(b);
    expect(e.labour.map((l) => l.cost.low)).toEqual([expect.closeTo(half * 50), expect.closeTo(half * 10)]);
  });

  it("drops labour when someone does the work themselves", () => {
    const e = estimate(brief({}), { diy: true });
    expect(e.labour).toEqual([]);
    expect(e.total.low).toBeCloseTo(e.materialsTotal);
    expect(e.total.high).toBeCloseTo(e.materialsTotal * 1.1);
  });

  it("multiplies countable things", () => {
    const e = estimate({ ...startingBrief("dining"), choices: one("diningChair", "chair-lisabo", 6) });
    expect(e.materials[0]!.cost).toBe(300);
  });
});

describe("catalogue and choices", () => {
  it("has unique ids, sane prices and https links", () => {
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
    for (const p of products) {
      expect(p.price, p.id).toBeGreaterThan(0);
      expect(p.url, p.id).toMatch(/^https:\/\//);
      expect(p.colour, p.id).toMatch(/^#[0-9A-F]{6}$/i);
      expect(p.checked, p.id).toMatch(/^2026-\d\d-\d\d$/);
    }
  });

  it("makes a valid plan for every room, style and budget", () => {
    for (const room of rooms) for (const s of styles) for (const t of tiers) {
      const b = startingBrief(room.id, s.id, t.id);
      expect(parseBrief(JSON.parse(JSON.stringify(b)))).toEqual(b);
      const e = estimate(b);
      expect(e.materials).toHaveLength(b.choices.length);
      expect(e.total.high).toBeGreaterThan(e.total.low);
    }
  });

  it("puts style before budget", () => {
    expect(bestProduct("sofa", "country", 2).id).toBe("sofa-ektorp");
    expect(bestProduct("bath", "country", 2).id).toBe("bath-duke");
  });

  it("can price and point at everything in the sample room", () => {
    expect(parseBrief(sampleBrief)).toEqual(sampleBrief);
    for (const c of sampleBrief.choices) expect(samplePoints[c.feature]).toBeDefined();
  });
});

describe("parseBrief", () => {
  const good = () => JSON.parse(JSON.stringify(startingBrief("living")));
  it.each([
    ["nothing", () => null],
    ["an unknown room", () => ({ ...good(), room: "garage" })],
    ["a huge room", () => ({ ...good(), size: { width: 900, length: 4, height: 2 } })],
    ["no choices", () => ({ ...good(), choices: [] })],
    ["a product from the wrong category", () => ({ ...good(), choices: one("sofa", "rug-stoense") })],
    ["a made-up product", () => ({ ...good(), choices: one("sofa", "x") })],
    ["a repeated feature", () => ({ ...good(), choices: [...one("sofa", "sofa-kivik"), ...one("sofa", "sofa-kivik")] })],
    ["a fractional count", () => ({ ...good(), choices: one("sofa", "sofa-kivik", 1.5) })],
  ])("rejects %s", (_, make) => expect(parseBrief(make())).toBeNull());
});
