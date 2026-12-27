/** What a person asks for, and how that turns into a list of products. */
import { getProduct, inCategory, type Category, type Product, type Style, type Tier } from "./catalogue";

export type RoomType = "living" | "bedroom" | "dining" | "office" | "kitchen" | "bathroom";

export const styles: { id: Style; name: string; description: string; colours: string[] }[] = [
  { id: "scandi", name: "Scandi", description: "Pale wood, soft neutrals, lots of light", colours: ["#E4DCCD", "#C49A6C", "#BCC5B7", "#E9E4D8"] },
  { id: "midcentury", name: "Mid-century", description: "Walnut, olive and brass", colours: ["#6B4528", "#A39F78", "#C2A05F", "#3E4F47"] },
  { id: "industrial", name: "Industrial", description: "Charcoal, black metal, raw wood", colours: ["#4B4C4E", "#8F8F8B", "#1F1F1F", "#A3754A"] },
  { id: "country", name: "Country", description: "Painted wood, sage and natural weaves", colours: ["#B4B99F", "#DCCFB4", "#EDE7DA", "#BF9F6E"] },
  { id: "minimal", name: "Minimal", description: "Plain lines, white and stone", colours: ["#F7F7F4", "#B9B5AE", "#D8B98D", "#55565A"] },
];

export const tiers: { id: Tier; name: string }[] = [
  { id: 1, name: "Value" },
  { id: 2, name: "Mid-range" },
  { id: 3, name: "Premium" },
];

export interface Feature {
  id: string;
  name: string;
  category: Category;
  /** How many to start with, for things sold one at a time. */
  count?: number;
  /** Selected when the room type is first chosen. */
  on: boolean;
}

export interface Room {
  id: RoomType;
  name: string;
  /** Starting size in metres. The person corrects it. */
  size: Size;
  features: Feature[];
}

export interface Size {
  width: number;
  length: number;
  height: number;
}

const paint: Feature = { id: "paint", name: "Paint the walls", category: "paint", on: true };
const flooring: Feature = { id: "floor", name: "New flooring", category: "floor", on: true };
const pendant: Feature = { id: "pendant", name: "Ceiling light", category: "pendant", on: true };
const rug: Feature = { id: "rug", name: "Rug", category: "rug", on: true };
const curtains: Feature = { id: "curtains", name: "Curtains", category: "curtains", count: 1, on: true };
const bookcase: Feature = { id: "bookcase", name: "Bookcase", category: "bookcase", count: 1, on: false };

export const rooms: Room[] = [
  {
    id: "living",
    name: "Living room",
    size: { width: 4.2, length: 5, height: 2.4 },
    features: [
      paint,
      flooring,
      { id: "sofa", name: "Sofa", category: "sofa", on: true },
      { id: "coffeeTable", name: "Coffee table", category: "coffeeTable", on: true },
      rug,
      pendant,
      { id: "floorLamp", name: "Floor lamp", category: "floorLamp", on: true },
      curtains,
      { id: "tvUnit", name: "TV unit", category: "tvUnit", on: false },
      bookcase,
    ],
  },
  {
    id: "bedroom",
    name: "Bedroom",
    size: { width: 3.4, length: 4, height: 2.4 },
    features: [
      paint,
      flooring,
      { id: "bed", name: "Bed frame", category: "bed", on: true },
      { id: "bedside", name: "Bedside tables", category: "bedside", count: 2, on: true },
      { id: "wardrobe", name: "Wardrobe", category: "wardrobe", on: true },
      curtains,
      pendant,
      { ...rug, on: false },
      { id: "floorLamp", name: "Floor lamp", category: "floorLamp", on: false },
    ],
  },
  {
    id: "dining",
    name: "Dining room",
    size: { width: 3.4, length: 4, height: 2.4 },
    features: [
      paint,
      flooring,
      { id: "diningTable", name: "Dining table", category: "diningTable", on: true },
      { id: "diningChair", name: "Dining chairs", category: "diningChair", count: 4, on: true },
      pendant,
      curtains,
      { ...rug, on: false },
      bookcase,
    ],
  },
  {
    id: "office",
    name: "Home office",
    size: { width: 2.6, length: 3.2, height: 2.4 },
    features: [
      paint,
      flooring,
      { id: "desk", name: "Desk", category: "desk", on: true },
      { ...bookcase, on: true },
      pendant,
      { ...rug, on: false },
      { ...curtains, on: false },
      { id: "floorLamp", name: "Floor lamp", category: "floorLamp", on: false },
    ],
  },
  {
    id: "kitchen",
    name: "Kitchen",
    size: { width: 3, length: 4, height: 2.4 },
    features: [
      paint,
      { id: "floor", name: "New floor tiles", category: "floorTile", on: true },
      { id: "splashback", name: "Tiled splashback", category: "wallTile", on: true },
      { id: "worktop", name: "New worktops", category: "worktop", on: true },
      { id: "tap", name: "Kitchen tap", category: "kitchenTap", on: true },
      pendant,
    ],
  },
  {
    id: "bathroom",
    name: "Bathroom",
    size: { width: 2, length: 2.6, height: 2.4 },
    features: [
      { id: "floor", name: "New floor tiles", category: "floorTile", on: true },
      { id: "wallTiles", name: "Tile the walls to half height", category: "wallTile", on: true },
      { ...paint, name: "Paint above the tiles" },
      { id: "vanity", name: "Vanity unit", category: "vanity", on: true },
      { id: "basinTap", name: "Basin tap", category: "basinTap", on: true },
      { id: "toilet", name: "Toilet", category: "toilet", on: true },
      { id: "bath", name: "Bath", category: "bath", on: true },
    ],
  },
];

export function getRoom(id: string): Room | undefined {
  return rooms.find((r) => r.id === id);
}

/** One chosen thing in the design. */
export interface Choice {
  feature: string;
  product: string;
  count: number;
}

export interface Brief {
  room: RoomType;
  size: Size;
  style: Style;
  tier: Tier;
  choices: Choice[];
  notes: string;
}

/** Picks the product that best fits the style first and the budget second. */
export function bestProduct(category: Category, style: Style, tier: Tier): Product {
  const score = (p: Product) => (p.styles.includes(style) ? 0 : 10) + Math.abs(p.tier - tier) * 2 + (p.tier > tier ? 1 : 0);
  const sorted = [...inCategory(category)].sort((a, b) => score(a) - score(b) || a.price - b.price);
  return sorted[0]!;
}

export function chooseFor(feature: Feature, style: Style, tier: Tier): Choice {
  return { feature: feature.id, product: bestProduct(feature.category, style, tier).id, count: feature.count ?? 1 };
}

export function startingBrief(room: RoomType, style: Style = "scandi", tier: Tier = 2): Brief {
  const r = getRoom(room)!;
  return {
    room,
    size: r.size,
    style,
    tier,
    choices: r.features.filter((f) => f.on).map((f) => chooseFor(f, style, tier)),
    notes: "",
  };
}

export const limits = {
  width: [1, 15],
  length: [1, 15],
  height: [2, 5],
  count: [1, 12],
  notes: 500,
} as const;

const between = (n: unknown, [lo, hi]: readonly [number, number]): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi;

/** Checks a brief that came from outside. Returns null when anything is off. */
export function parseBrief(input: unknown): Brief | null {
  if (typeof input !== "object" || input === null) return null;
  const b = input as Record<string, unknown>;
  const room = typeof b.room === "string" ? getRoom(b.room) : undefined;
  const style = styles.find((s) => s.id === b.style);
  const tier = tiers.find((t) => t.id === b.tier);
  const size = b.size as Partial<Size> | undefined;
  if (!room || !style || !tier || !size) return null;
  if (!between(size.width, limits.width) || !between(size.length, limits.length) || !between(size.height, limits.height)) return null;
  if (!Array.isArray(b.choices) || b.choices.length === 0) return null;

  const seen = new Set<string>();
  const choices: Choice[] = [];
  for (const raw of b.choices as unknown[]) {
    const c = raw as Partial<Choice> | null;
    const feature = room.features.find((f) => f.id === c?.feature);
    const product = typeof c?.product === "string" ? getProduct(c.product) : undefined;
    if (!feature || !product || product.category !== feature.category || seen.has(feature.id)) return null;
    if (!between(c?.count, limits.count) || !Number.isInteger(c?.count)) return null;
    seen.add(feature.id);
    choices.push({ feature: feature.id, product: product.id, count: c!.count! });
  }
  const notes = typeof b.notes === "string" ? b.notes.slice(0, limits.notes).trim() : "";
  return {
    room: room.id,
    size: { width: size.width, length: size.length, height: size.height },
    style: style.id,
    tier: tier.id,
    choices,
    notes,
  };
}
