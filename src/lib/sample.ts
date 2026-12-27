import type { Brief } from "./plan";

/** The room on the front page. Both pictures are 3D renders of one model, not AI output. */
export const sample = {
  before: "/sample/before.jpg",
  after: "/sample/after.jpg",
  width: 1500,
  height: 1000,
};

export const sampleBrief: Brief = {
  room: "living",
  size: { width: 5.4, length: 4.2, height: 2.4 },
  style: "scandi",
  tier: 3,
  choices: [
    { feature: "paint", product: "paint-tranquil-dawn", count: 1 },
    { feature: "floor", product: "floor-richmond-herringbone", count: 1 },
    { feature: "sofa", product: "sofa-kivik", count: 1 },
    { feature: "coffeeTable", product: "coffee-stockholm", count: 1 },
    { feature: "rug", product: "rug-stoense", count: 1 },
    { feature: "pendant", product: "pendant-sinnerlig", count: 1 },
    { feature: "floorLamp", product: "lamp-lauters", count: 1 },
    { feature: "curtains", product: "curtain-dytag", count: 1 },
  ],
  notes: "",
};

/** Where each item sits in the "after" picture, as a percentage from the top left. */
export const samplePoints: Record<string, [x: number, y: number]> = {
  paint: [63, 33],
  floor: [92, 85],
  sofa: [54.7, 60],
  coffeeTable: [58, 69],
  rug: [40, 88],
  pendant: [54, 25],
  floorLamp: [39.8, 42],
  curtains: [22.6, 41],
};
