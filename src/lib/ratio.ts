/** Picture shapes the image model can return. Photos are trimmed to the nearest one so before and after line up. */
export const ratios = ["1:1", "4:5", "5:4", "3:4", "4:3", "2:3", "3:2", "9:16", "16:9", "21:9"] as const;
export type Ratio = (typeof ratios)[number];

export function ratioValue(r: Ratio): number {
  const [w, h] = r.split(":").map(Number);
  return w! / h!;
}

export function nearestRatio(width: number, height: number): Ratio {
  const target = Math.log(width / height);
  return [...ratios].sort((a, b) => Math.abs(Math.log(ratioValue(a)) - target) - Math.abs(Math.log(ratioValue(b)) - target))[0]!;
}

/** The largest centred area of the picture that has the given shape. */
export function cropTo(width: number, height: number, r: Ratio) {
  const v = ratioValue(r);
  const w = Math.min(width, Math.round(height * v));
  const h = Math.min(height, Math.round(width / v));
  return { left: Math.floor((width - w) / 2), top: Math.floor((height - h) / 2), width: w, height: h };
}
