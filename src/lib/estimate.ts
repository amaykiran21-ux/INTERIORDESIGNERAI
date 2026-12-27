/**
 * Turns a brief into quantities and prices.
 *
 * Materials use catalogue prices. Labour uses published UK price guides, as a
 * low to high range. Everything here is a planning figure, not a quote.
 */
import { getProduct, type Category, type Product } from "./catalogue";
import { getRoom, type Brief, type Size } from "./plan";

/** Trades, named so that a builder directory can match on them later. */
export type Trade = "decorator" | "floorer" | "tiler" | "electrician" | "plumber" | "kitchenFitter" | "handyperson";

export const tradeNames: Record<Trade, string> = {
  decorator: "Painter and decorator",
  floorer: "Floor fitter",
  tiler: "Tiler",
  electrician: "Electrician",
  plumber: "Plumber or bathroom fitter",
  kitchenFitter: "Kitchen fitter",
  handyperson: "Handyperson",
};

const guide = (slug: string) => `https://www.checkatrade.com/blog/cost-guides/${slug}/`;

export const labourSources = [
  { name: "Checkatrade: painting", url: guide("painter-decorator-prices") },
  { name: "Checkatrade: laminate", url: "https://www.checkatrade.com/blog/cost-guides/laminate-flooring-fitting-cost" },
  { name: "Checkatrade: LVT", url: guide("lvt-flooring-cost") },
  { name: "Checkatrade: wood flooring", url: guide("wooden-flooring-cost") },
  { name: "Checkatrade: carpet", url: guide("carpet-fitting-cost") },
  { name: "Checkatrade: tiling", url: guide("tiling-cost") },
  { name: "Checkatrade: bathrooms", url: guide("new-bathroom-cost") },
  { name: "Checkatrade: worktops", url: guide("replacing-kitchen-worktops-cost") },
  { name: "Checkatrade: kitchen taps", url: guide("cost-install-kitchen-sink-and-taps") },
  { name: "Checkatrade: handyperson", url: guide("handyman-prices") },
  { name: "MyJobQuote: light fittings", url: "https://www.myjobquote.co.uk/costs/installing-light-fittings" },
];

export const assumptions = {
  /** Share of wall taken up by doors and windows. */
  openings: 0.15,
  coats: 2,
  /** Extra material for cuts and breakages. */
  waste: 0.1,
  splashbackHeight: 0.6,
  worktopDepth: 0.62,
  /** Adhesive, grout, filler, underlay and trims, as a share of surface materials. */
  sundries: 0.1,
  /** Added to the top of the range. */
  contingency: 0.1,
  /** Guide prices are usually before VAT, so the top of the labour range adds it. */
  vat: 0.2,
};

export interface Range {
  low: number;
  high: number;
}

export interface MaterialLine {
  feature: string;
  featureName: string;
  product: Product;
  /** How many units to buy. */
  units: number;
  /** Such as "3 tins for 38 m² of wall". */
  quantity: string;
  cost: number;
}

export interface LabourLine {
  feature: string;
  trade: Trade;
  job: string;
  cost: Range;
}

export interface Estimate {
  materials: MaterialLine[];
  labour: LabourLine[];
  sundries: number;
  materialsTotal: number;
  labourTotal: Range;
  total: Range;
}

export function areas(size: Size) {
  const floor = size.width * size.length;
  const perimeter = 2 * (size.width + size.length);
  const walls = perimeter * size.height * (1 - assumptions.openings);
  return { floor, walls, run: Math.max(size.width, size.length) };
}

const surfaces: Category[] = ["paint", "floor", "floorTile", "wallTile", "worktop"];
const round1 = (n: number) => Math.round(n * 10) / 10;
/** Rounds up, ignoring floating point dust such as 3.0000000004. */
const ceil = (n: number) => Math.ceil(n - 1e-9);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** How much surface a feature covers, in square metres (or metres of worktop). */
function coverage(brief: Brief, category: Category): number {
  const a = areas(brief.size);
  const tiledHalf = brief.room === "bathroom" && brief.choices.some((c) => c.feature === "wallTiles");
  switch (category) {
    case "floor":
    case "floorTile":
      return a.floor;
    case "wallTile":
      return brief.room === "kitchen" ? a.run * assumptions.splashbackHeight : a.walls / 2;
    case "paint":
      return tiledHalf ? a.walls / 2 : a.walls;
    case "worktop":
      return a.run;
    default:
      return 0;
  }
}

function buy(product: Product, area: number, count: number): { units: number; quantity: string } {
  const { sold } = product;
  switch (sold.by) {
    case "tin": {
      const units = ceil((area * assumptions.coats) / (sold.size * sold.coverage));
      return { units, quantity: `${plural(units, "tin")}, ${assumptions.coats} coats on ${round1(area)} m²` };
    }
    case "pack": {
      const units = ceil((area * (1 + assumptions.waste)) / sold.size);
      return { units, quantity: `${plural(units, "pack")} for ${round1(area)} m²` };
    }
    case "m2": {
      const units = ceil(area * (1 + assumptions.waste) * 10) / 10;
      return { units, quantity: `${units} m² for ${round1(area)} m²` };
    }
    case "length": {
      const units = ceil(area / sold.size);
      return { units, quantity: `${plural(units, "length")} for ${round1(area)} m` };
    }
    case "each":
      return { units: count, quantity: `${count}` };
  }
}

function labourFor(product: Product, area: number, count: number): Omit<LabourLine, "feature"> | null {
  const per = (trade: Trade, job: string, low: number, high: number, times: number) => ({
    trade,
    job,
    cost: { low: low * times, high: high * times * (1 + assumptions.vat) },
  });
  // Flat-pack furniture: hours to build, at handyperson rates of £30 to £50 an hour.
  const build = (job: string, hours: number) => per("handyperson", job, 30, 50, hours * count);

  switch (product.category) {
    case "paint":
      return per("decorator", "Paint the walls", 10, 20, area);
    case "floor":
      if (product.id.startsWith("carpet-")) return per("floorer", "Fit carpet and underlay", 15, 22, area);
      if (product.name.includes("laminate")) return per("floorer", "Lay laminate", 15, 40, area);
      // The guide's average to high rates: its £10 low doesn't fit herringbone, which is all we list.
      if (product.name.includes("LVT")) return per("floorer", "Lay LVT", 45, 60, area);
      return per("floorer", "Lay wood floor", 45, 60, area);
    case "floorTile":
      return per("tiler", "Tile the floor", 50, 60, area);
    case "wallTile":
      return per("tiler", "Tile the walls", 50, 60, area);
    case "worktop":
      return per("kitchenFitter", "Replace worktops", 40, 60, area * assumptions.worktopDepth);
    case "kitchenTap":
      return per("plumber", "Swap the kitchen tap", 80, 150, count);
    case "vanity":
      return per("plumber", "Fit vanity unit and basin", 150, 300, count);
    case "toilet":
      return per("plumber", "Fit toilet", 175, 350, count);
    case "bath":
      return per("plumber", "Fit bath", 250, 400, count);
    case "pendant":
      return per("electrician", "Swap the ceiling light", 40, 80, count);
    case "curtains":
      return per("handyperson", "Fit curtain rail", 45, 60, count);
    case "bed":
      return build("Build the bed", 1.5);
    case "wardrobe":
      return build("Build the wardrobe", 3);
    case "diningTable":
      return build("Build the table", 1);
    case "desk":
      return build("Build the desk", 1);
    case "tvUnit":
      return build("Build the TV unit", 1);
    case "bookcase":
      return build("Build and fix the bookcase", 0.75);
    default:
      return null;
  }
}

export function estimate(brief: Brief, options: { diy?: boolean } = {}): Estimate {
  const room = getRoom(brief.room)!;
  const materials: MaterialLine[] = [];
  const labour: LabourLine[] = [];

  for (const choice of brief.choices) {
    const feature = room.features.find((f) => f.id === choice.feature);
    const product = getProduct(choice.product);
    if (!feature || !product) continue;
    const area = coverage(brief, product.category);
    const { units, quantity } = buy(product, area, choice.count);
    materials.push({ feature: feature.id, featureName: feature.name, product, units, quantity, cost: units * product.price });
    const job = options.diy ? null : labourFor(product, area, choice.count);
    if (job) labour.push({ feature: feature.id, ...job });
  }

  const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
  const sundries = assumptions.sundries * sum(materials.filter((m) => surfaces.includes(m.product.category)).map((m) => m.cost));
  const materialsTotal = sum(materials.map((m) => m.cost)) + sundries;
  const labourTotal = { low: sum(labour.map((l) => l.cost.low)), high: sum(labour.map((l) => l.cost.high)) };
  return {
    materials,
    labour,
    sundries,
    materialsTotal,
    labourTotal,
    total: {
      low: materialsTotal + labourTotal.low,
      high: (materialsTotal + labourTotal.high) * (1 + assumptions.contingency),
    },
  };
}

const pounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });
const pence = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
export const money = (n: number) => pounds.format(n);
/** For shelf prices, where the pence matter. */
export const price = (n: number) => (Number.isInteger(n) ? pounds.format(n) : pence.format(n));
/** Totals are planning figures, so they are rounded to the nearest £10. */
export const roughly = (n: number) => pounds.format(Math.round(n / 10) * 10);
