/** The words sent to the image model, and to the model that checks its work. */
import { getProduct } from "./catalogue";
import { getRoom, styles, type Brief } from "./plan";

function changes(brief: Brief): string[] {
  const room = getRoom(brief.room)!;
  return brief.choices.map((c) => {
    const feature = room.features.find((f) => f.id === c.feature)!;
    const product = getProduct(c.product)!;
    const count = product.sold.by === "each" && c.count > 1 ? `${c.count} x ` : "";
    return `${feature.name}: ${count}${product.look} (${product.name}).`;
  });
}

export function designPrompt(brief: Brief, problems: string[] = []): string {
  const room = getRoom(brief.room)!;
  const style = styles.find((s) => s.id === brief.style)!;
  const { width, length, height } = brief.size;
  return [
    `This is a photo of a real ${room.name.toLowerCase()}, about ${width} m by ${length} m with a ${height} m ceiling. Edit this photo to show the same room after a redesign in a ${style.name} style (${style.description.toLowerCase()}).`,
    "Keep the room itself exactly as it is. The camera position, lens, perspective and framing stay the same. Every wall, corner, ceiling line, window, door, radiator, fireplace, socket, alcove, beam and built-in unit stays at the same coordinates, with the same size and shape. The view through the windows and the direction of the daylight stay the same.",
    "Make these changes, using exactly these products:",
    ...changes(brief).map((c) => `- ${c}`),
    "Replace old items of the same kind with the new ones, in a sensible place, at true scale for the room, without blocking doors or radiators. Take away clutter. Leave every surface and fitting that is not listed as it is in the photo.",
    ...(brief.notes ? [`The person who lives here also asked for the following. Follow it where it does not change the structure of the room: "${brief.notes.replaceAll('"', "'")}"`] : []),
    ...(problems.length ? [`An earlier attempt got these things wrong. Get them right this time: ${problems.join("; ")}.`] : []),
    "The result is a natural, realistic interior photograph with no text, labels, logos or people.",
  ].join("\n");
}

export function checkPrompt(brief: Brief): string {
  return [
    "The first picture is a photo of a room. The second is meant to show the same room, from the same camera position, after redecorating.",
    "Compare the fixed structure only: walls, corners, ceiling, windows, doors, radiators, fireplaces, alcoves, beams, built-in units, and the camera viewpoint.",
    "Ignore paint, flooring, tiles, worktops, taps, bathroom fittings, furniture, lights, curtains, rugs and ornaments, which were meant to change. Something hidden behind new furniture or curtains is not a change.",
    "Set layoutKept to false if any fixed feature was added, removed, moved or clearly resized, or if the viewpoint changed. List each such difference in plain words of under 12 words.",
    "Then list in missing the names of any of these requested items that cannot be seen in the second picture, using the names exactly as given:",
    ...getRoom(brief.room)!
      .features.filter((f) => brief.choices.some((c) => c.feature === f.id))
      .map((f) => `- ${f.name}`),
  ].join("\n");
}

export const checkSchema = {
  type: "object",
  properties: {
    layoutKept: { type: "boolean" },
    differences: { type: "array", items: { type: "string" } },
    missing: { type: "array", items: { type: "string" } },
  },
  required: ["layoutKept", "differences", "missing"],
};
