/**
 * The product catalogue.
 *
 * Every price was read from the retailer page in `url` on the date in `checked`.
 * Prices include VAT. They are not live: re-check them before relying on them,
 * and replace this file with retailer feeds when those are available.
 */

export type Style = "scandi" | "midcentury" | "industrial" | "country" | "minimal";
export type Tier = 1 | 2 | 3;

export type Category =
  | "paint"
  | "floor"
  | "floorTile"
  | "wallTile"
  | "sofa"
  | "coffeeTable"
  | "tvUnit"
  | "rug"
  | "pendant"
  | "floorLamp"
  | "curtains"
  | "bookcase"
  | "bed"
  | "bedside"
  | "wardrobe"
  | "diningTable"
  | "diningChair"
  | "desk"
  | "worktop"
  | "kitchenTap"
  | "vanity"
  | "basinTap"
  | "toilet"
  | "bath";

/**
 * How a product is sold, which decides how many you need.
 * - tin: `size` is litres, `coverage` is square metres per litre per coat
 * - pack: `size` is square metres per pack, `price` is per pack
 * - m2: sold by the square metre
 * - length: `size` is metres per length
 * - each: a single item
 */
export type Sold =
  | { by: "tin"; size: number; coverage: number }
  | { by: "pack"; size: number }
  | { by: "m2" }
  | { by: "length"; size: number }
  | { by: "each" };

export type SupplierId =
  | "ikea"
  | "bandq"
  | "tilemountain"
  | "flooringsuperstore"
  | "victorianplumbing";

export interface Supplier {
  id: SupplierId;
  name: string;
}

export interface Product {
  id: string;
  category: Category;
  name: string;
  supplier: SupplierId;
  /** Pounds, including VAT, per unit described by `sold`. */
  price: number;
  sold: Sold;
  tier: Tier;
  styles: Style[];
  /** What it looks like, in words. This goes into the image prompt. */
  look: string;
  /** Main colour, for the swatch beside each line. */
  colour: string;
  url: string;
  checked: string;
}

export const suppliers: Record<SupplierId, Supplier> = {
  ikea: { id: "ikea", name: "IKEA" },
  bandq: { id: "bandq", name: "B&Q" },
  tilemountain: { id: "tilemountain", name: "Tile Mountain" },
  flooringsuperstore: { id: "flooringsuperstore", name: "Flooring Superstore" },
  victorianplumbing: { id: "victorianplumbing", name: "Victorian Plumbing" },
};

const each: Sold = { by: "each" };
const m2: Sold = { by: "m2" };
const tin = (size: number, coverage = 13): Sold => ({ by: "tin", size, coverage });
const ikea = (slug: string) => `https://www.ikea.com/gb/en/p/${slug}/`;
const tile = (slug: string) => `https://www.tilemountain.co.uk/${slug}`;
const floor = (slug: string) => `https://www.flooringsuperstore.com/${slug}.html`;
const bath = (slug: string) => `https://www.victorianplumbing.co.uk/${slug}`;
const bqMatt =
  "https://www.diy.com/painting-decorating/paint.cat?Brand=Dulux&Finish+group=Matt&Size+option=5L";
const bqGreen =
  "https://www.diy.com/painting-decorating/paint.cat?Colour+group=Green&Navigation+type=Emulsion";

type Row = [
  id: string,
  name: string,
  price: number,
  tier: Tier,
  styles: Style[],
  look: string,
  colour: string,
  url: string,
  sold?: Sold,
];

function rows(category: Category, supplier: SupplierId, checked: string, list: Row[]): Product[] {
  return list.map(([id, name, price, tier, styles, look, colour, url, sold]) => ({
    id,
    category,
    supplier,
    checked,
    name,
    price,
    tier,
    styles,
    look,
    colour,
    url,
    sold: sold ?? each,
  }));
}

export const products: Product[] = [
  ...rows("paint", "bandq", "2026-10-27", [
    ["paint-brilliant-white", "Dulux Pure Brilliant White matt, 5L", 25, 1, ["minimal", "scandi", "industrial"], "clean bright white matt walls", "#F7F7F4", bqMatt, tin(5)],
    ["paint-natural-hessian", "Dulux Natural Hessian matt, 5L", 40, 2, ["country", "midcentury"], "warm pale beige matt walls", "#DCCFB4", bqMatt, tin(5)],
    ["paint-natural-slate", "Dulux Natural Slate matt, 5L", 40, 2, ["industrial", "minimal"], "mid stone-grey matt walls", "#8F8F8B", bqMatt, tin(5)],
    ["paint-overtly-olive", "Dulux Overtly Olive matt, 5L", 40, 2, ["midcentury", "country"], "soft olive green matt walls", "#A39F78", bqMatt, tin(5)],
  ]),
  ...rows("paint", "bandq", "2026-12-26", [
    ["paint-egyptian-cotton", "Dulux Egyptian Cotton matt, 5L", 40, 2, ["scandi", "country", "minimal"], "warm off-white matt walls with a faint stone tint", "#E4DCCD", "https://www.diy.com/departments/dulux-walls-ceilings-egyptian-cotton-matt-emulsion-paint-5l/126288_BQ.prd", tin(5)],
    ["paint-tranquil-dawn", "Dulux Tranquil Dawn matt, 5L", 40, 2, ["scandi", "country", "midcentury"], "pale misty grey-green matt walls", "#BCC5B7", "https://www.diy.com/departments/dulux-tranquil-dawn-matt-wall-ceiling-emulsion-paint-5l/5010212673881_BQ.prd", tin(5)],
    ["paint-pine-needle", "Dulux Pine Needle matt, 2.5L", 25, 2, ["midcentury", "industrial"], "deep dark pine green matt walls", "#3E4F47", "https://www.diy.com/departments/dulux-pine-needle-matt-wall-ceiling-emulsion-paint-2-5l/5010212673874_BQ.prd", tin(2.5)],
    ["paint-vert-de-terre", "Farrow & Ball Vert De Terre modern emulsion, 2.5L", 66, 3, ["country", "scandi", "midcentury"], "muted sage green matt walls", "#B4B99F", bqGreen, tin(2.5, 12)],
  ]),

  ...rows("floor", "flooringsuperstore", "2026-12-26", [
    ["floor-farmhouse-summer", "Farmhouse Summer Oak laminate", 12.79, 1, ["scandi", "country", "minimal"], "light natural oak laminate planks", "#CDAE84", floor("farmhouse-summer-oak-laminate-flooring"), m2],
    ["floor-loft-midnight", "Loft Midnight Grey laminate", 10.23, 1, ["industrial"], "dark charcoal-grey wood-grain laminate planks", "#55534F", floor("loft-midnight-grey-laminate-flooring"), m2],
    ["floor-palazzo-herringbone", "Herringbone Palazzo Oak laminate", 19.2, 1, ["midcentury"], "warm oak laminate in a herringbone pattern", "#BB9263", floor("herringbone-palazzo-oak-laminate-flooring"), m2],
    ["floor-lvt-herringbone", "Asenso Herringbone Natural Oak LVT", 39.99, 2, ["scandi", "midcentury", "country"], "natural oak luxury vinyl in a herringbone pattern", "#C29A6B", floor("herringbone-natural-oak-lvt-flooring"), { by: "pack", size: 1.25 }],
    ["floor-lvt-grey", "Asenso Herringbone Light Grey Oak LVT", 39.99, 2, ["minimal", "industrial"], "pale grey oak luxury vinyl in a herringbone pattern", "#B5AEA3", floor("herringbone-light-grey-oak-lvt-flooring"), { by: "pack", size: 1.25 }],
    ["floor-richmond-herringbone", "Richmond Herringbone Natural Oak engineered wood", 79.86, 3, ["scandi", "midcentury", "country", "minimal"], "real natural oak engineered wood blocks laid in a herringbone pattern", "#C49A6C", floor("richmond-herringbone-natural-oak-brushed-lacquered-engineered-wood-flooring"), { by: "pack", size: 1.92 }],
    ["carpet-alabaster", "Everyday Alabaster Off White flecked carpet", 15.99, 1, ["scandi", "minimal", "country"], "off-white flecked short-pile carpet", "#DDD6C8", floor("everyday-alabaster-off-white-flecked-carpet"), m2],
    ["carpet-saxon-stone", "Classic Saxon Stone twist carpet", 25.59, 2, ["minimal", "industrial"], "soft silver-grey twist-pile carpet", "#B9B5AE", floor("classic-saxon-stone"), m2],
    ["carpet-beige-herringbone", "Sensation Beige Aztec Herringbone carpet", 31.99, 3, ["country", "midcentury"], "beige carpet with a woven herringbone pattern", "#CBBBA0", floor("sensation-beige-aztec-herringbone-carpet"), m2],
  ]),

  ...rows("floorTile", "tilemountain", "2026-12-26", [
    ["ftile-urban-grey", "Urban Grey cement effect matt porcelain, 600x300", 13.95, 1, ["industrial", "minimal"], "mid-grey cement-effect matt rectangular floor tiles", "#9B9A97", tile("urban-grey-cement-effect-matt-porcelain-wall-and-floor-tile"), m2],
    ["ftile-carrara-matt", "Carrara White Matt Marble porcelain, 605x605", 17.95, 1, ["minimal", "scandi", "country"], "white marble-effect matt square floor tiles with fine grey veins", "#E6E5E2", tile("palatina-white-matt-floor-tile"), m2],
    ["ftile-trunk-oak", "Trunk Natural Oak wood effect porcelain, 1200x230", 24.99, 2, ["scandi", "midcentury", "country"], "natural oak wood-effect porcelain plank tiles", "#C1A078", tile("trunk-natural-oak-wood-effect-anti-slip-porcelain-floor-tile"), m2],
    ["ftile-terrazzo", "Trend White Terrazzo Multicolour, 600x600", 26.95, 2, ["midcentury", "scandi"], "white terrazzo square floor tiles with multicoloured chips", "#E3DDD2", tile("trend-nacar-decor"), m2],
    ["ftile-marmostone", "Marmostone Anthracite stone effect porcelain, 1200x600", 19.95, 2, ["industrial", "minimal"], "large anthracite stone-effect matt floor tiles", "#4B4C4E", tile("marmostone-anthracite-rectified-matt-stone-effect-porcelain-wall-and-floor-tile"), m2],
    ["ftile-roca-limestone", "Roca Limestone Effect Ivory matt porcelain, 600x600", 27.99, 3, ["country", "scandi", "minimal"], "ivory limestone-effect matt square floor tiles", "#DED5C3", tile("roca-limestone-effect-ivory-matt-porcelain-floor-tile"), m2],
  ]),

  ...rows("wallTile", "tilemountain", "2026-12-26", [
    ["wtile-metro-white", "Metro White wall tile, 200x100", 11.99, 1, ["industrial", "minimal", "scandi", "country"], "white gloss brick-bond metro wall tiles", "#F3F3F0", tile("p-metro-white-wall-tile-2149"), m2],
    ["wtile-carrera-polished", "Carrera White polished marble effect, 1200x600", 20.99, 2, ["minimal"], "large polished white marble-effect wall tiles with soft grey veins", "#EAE9E6", tile("carrera-white-marble-effect-rectified-polished-porcelain-wall-and-floor-tile"), m2],
    ["wtile-kitkat-green", "Rubik Green Kit Kat gloss ceramic, 300x150", 31.95, 2, ["midcentury"], "green gloss finger-mosaic wall tiles stacked vertically", "#5E7F6C", tile("rubik-green-kit-kat-effect-gloss-ceramic-wall-tile"), m2],
    ["wtile-zellige-white", "Zellige Antique White gloss porcelain, 450x150", 33.95, 3, ["scandi", "country", "minimal"], "handmade-look antique white gloss zellige wall tiles with uneven sheen", "#EDE8DC", tile("zellige-antique-white-gloss-porcelain-tile"), m2],
    ["wtile-zellige-sage", "Zellige Sage Green gloss porcelain, 450x150", 33.95, 3, ["country", "midcentury", "scandi"], "handmade-look sage green gloss zellige wall tiles with uneven sheen", "#9FAE94", tile("zellige-sage-green-gloss-porcelain-tile"), m2],
  ]),

  ...rows("sofa", "ikea", "2026-12-26", [
    ["sofa-glostad", "GLOSTAD 3-seat sofa, Knisa dark grey", 149, 1, ["minimal", "industrial"], "simple compact three-seat sofa in dark grey fabric", "#4D4E50", ikea("glostad-3-seat-sofa-knisa-dark-grey-80595940")],
    ["sofa-saltmyran", "SALTMYRAN 3-seat sofa, Öreryd grey-beige", 249, 1, ["scandi", "country"], "three-seat sofa in grey-beige fabric", "#B9AF9F", ikea("saltmyran-3-seat-sofa-oereryd-grey-beige-70618517")],
    ["sofa-gullvalla", "GULLVALLA 3-seat sofa, Silkeryd grey-green", 299, 1, ["midcentury"], "three-seat sofa in grey-green fabric", "#7F8A7B", ikea("gullvalla-3-seat-sofa-silkeryd-grey-green-60618513")],
    ["sofa-landskrona", "LANDSKRONA 3-seat sofa, Gunnared dark grey/wood", 429, 2, ["midcentury", "industrial", "minimal"], "three-seat sofa in dark grey fabric raised on slim wooden legs", "#55565A", ikea("landskrona-3-seat-sofa-gunnared-dark-grey-wood-s19270313")],
    ["sofa-kivik", "KIVIK 3-seat sofa, Somneryd light brown-beige", 549, 2, ["scandi", "minimal"], "deep low three-seat sofa with wide arms in light brown-beige fabric", "#C5B59D", ikea("kivik-3-seat-sofa-somneryd-light-brown-beige-s69637611")],
    ["sofa-ektorp", "EKTORP 3-seat sofa, Kilanda light beige", 599, 2, ["country", "scandi"], "traditional three-seat sofa with rolled arms and a loose light beige cover", "#D6CBB8", ikea("ektorp-3-seat-sofa-kilanda-light-beige-s29509012")],
    ["sofa-vimle", "VIMLE 3-seat sofa, Johanneshov brown-beige", 849, 3, ["industrial", "country"], "boxy three-seat sofa in textured brown-beige fabric", "#A08E77", ikea("vimle-3-seat-sofa-johanneshov-brown-beige-s79635112")],
    ["sofa-stockholm", "STOCKHOLM 2025 3-seat sofa, Sundhamn beige", 1499, 3, ["midcentury", "scandi", "minimal"], "generous designer three-seat sofa with plump cushions in beige fabric", "#CDBFA8", ikea("stockholm-2025-3-seat-sofa-sundhamn-beige-20586095")],
  ]),

  ...rows("coffeeTable", "ikea", "2026-11-27", [
    ["coffee-lack", "LACK coffee table, black-brown, 90x55 cm", 19, 1, ["minimal", "industrial"], "plain square-edged black-brown coffee table", "#33291F", ikea("lack-coffee-table-black-brown-40104294")],
    ["coffee-vittsjo", "VITTSJÖ coffee table, light beige/glass, 75 cm", 49, 1, ["scandi", "country"], "round glass coffee table with a slim light beige metal frame", "#D9CFBD", ikea("vittsjoe-coffee-table-light-beige-glass-30604348")],
    ["coffee-hol", "HOL storage table, acacia, 98x50 cm", 89, 2, ["country"], "slatted acacia wood storage coffee table", "#9A6A3D", ikea("hol-storage-table-acacia-50161321")],
    ["coffee-borgeby", "BORGEBY coffee table, birch veneer, 70 cm", 129, 2, ["scandi", "minimal"], "round birch coffee table with a lower shelf", "#D8B98D", ikea("borgeby-coffee-table-birch-veneer-70389356")],
    ["coffee-ugglerum", "UGGLERUM coffee table, walnut veneer, 130x65 cm", 149, 2, ["midcentury"], "rectangular walnut coffee table", "#6B4528", ikea("ugglerum-coffee-table-walnut-veneer-60627980")],
    ["coffee-stockholm", "STOCKHOLM coffee table, walnut veneer, 180x59 cm", 279, 3, ["midcentury", "scandi"], "long low walnut coffee table with rounded corners, slim tapered legs and a lower shelf", "#6B4528", ikea("stockholm-coffee-table-walnut-veneer-70239710")],
    ["coffee-tarsele", "TARSELE coffee table, oak veneer/black, 114x72 cm", 299, 3, ["industrial", "minimal", "country"], "oak and black coffee table", "#B58B5B", ikea("tarsele-coffee-table-oak-veneer-black-70587605")],
  ]),

  ...rows("tvUnit", "ikea", "2026-12-12", [
    ["tv-lack", "LACK TV bench, black-brown, 120x35x36 cm", 40, 1, ["minimal", "industrial"], "simple low black-brown TV bench", "#33291F", ikea("lack-tv-bench-black-brown-20498937")],
    ["tv-kallax", "KALLAX TV bench, white stained oak effect, 147x60 cm", 49, 1, ["scandi"], "pale oak-effect TV bench with open cubes", "#D7C6AB", ikea("kallax-tv-bench-white-stained-oak-effect-80562096")],
    ["tv-besta-walnut", "BESTÅ TV bench with doors, brown walnut effect, 180 cm", 110, 2, ["midcentury"], "long low TV bench with walnut-effect doors", "#6F4B30", ikea("besta-tv-bench-with-doors-black-brown-lappviken-brown-walnut-effect-s09612171")],
    ["tv-hemnes", "HEMNES TV bench, white stain/light brown, 148 cm", 179, 2, ["country"], "white-stained solid pine TV bench with a light brown top", "#EDE7DA", ikea("hemnes-tv-bench-white-stain-light-brown-50413526")],
    ["tv-fjallbo", "FJÄLLBO TV bench, black, 150 cm", 149, 2, ["industrial"], "black metal TV bench with wire-mesh doors and a wood top", "#2A2A2A", ikea("fjaellbo-tv-bench-black-90339290")],
    ["tv-stockholm", "STOCKHOLM 2025 TV bench, oak veneer, 179 cm", 349, 3, ["scandi", "midcentury", "minimal"], "long oak TV bench with sliding doors", "#C39B6B", ikea("stockholm-2025-tv-bench-with-sliding-doors-oak-veneer-40586508")],
  ]),

  ...rows("rug", "ikea", "2026-11-27", [
    ["rug-tiokrona", "TIOKRONA flatwoven rug, natural, 160x230 cm", 49, 1, ["country", "scandi", "industrial"], "flatwoven natural-fibre rug", "#C9B48F", ikea("tiokrona-rug-flatwoven-natural-00628218")],
    ["rug-arende", "ÄRENDE high pile rug, off-white, 200x300 cm", 79, 1, ["minimal", "scandi"], "large off-white high-pile rug", "#E7E1D5", ikea("aerende-rug-high-pile-off-white-90628780")],
    ["rug-stoense", "STOENSE low pile rug, off-white, 200x300 cm", 129, 2, ["scandi", "minimal"], "large plain off-white low-pile rug", "#E9E4D8", ikea("stoense-rug-low-pile-off-white-20426808")],
    ["rug-lohals", "LOHALS flatwoven jute rug, natural, 160x230 cm", 129, 2, ["country", "industrial"], "natural jute rug in a chunky flat weave", "#BF9F6E", ikea("lohals-rug-flatwoven-natural-50277393")],
    ["rug-markblamme", "MARKBLÅMME low pile rug, multicolour check, 160x230 cm", 129, 2, ["midcentury"], "low-pile rug with a multicolour check pattern", "#B0764D", ikea("markblamme-rug-low-pile-multicolour-check-pattern-90625705")],
    ["rug-stockholm", "STOCKHOLM 2025 handwoven rug, white/brown/light blue, 170x240 cm", 225, 3, ["midcentury", "scandi", "country"], "handwoven flat rug in white, brown and light blue", "#C5B7A3", ikea("stockholm-2025-rug-flatwoven-white-brown-light-blue-handwoven-40593815")],
    ["rug-vollerslev", "VOLLERSLEV high pile rug, white, 200x300 cm", 349, 3, ["minimal", "industrial"], "thick white high-pile rug", "#EFECE5", ikea("vollerslev-rug-high-pile-white-60492542")],
  ]),

  ...rows("pendant", "ikea", "2026-11-24", [
    ["pendant-skurup", "SKURUP pendant lamp, black, 38 cm", 17, 1, ["industrial", "minimal"], "black metal dome pendant light", "#1E1E1E", ikea("skurup-pendant-lamp-black-80407114")],
    ["pendant-risbyn", "RISBYN / HAVSDJUP pendant lamp, onion shape/white, 57 cm", 20, 1, ["scandi", "minimal"], "large white onion-shaped paper pendant light", "#F2EEE4", ikea("risbyn-havsdjup-pendant-lamp-onion-shape-white-s29611081")],
    ["pendant-ranarp", "RANARP pendant lamp, off-white, 38 cm", 29, 1, ["country"], "off-white traditional metal pendant light", "#E9E1CF", ikea("ranarp-pendant-lamp-off-white-20390970")],
    ["pendant-solklint", "SOLKLINT pendant lamp, brass/grey glass, 22 cm", 22, 1, ["midcentury"], "small smoked-glass globe pendant light with brass fitting", "#A98B55", ikea("solklint-pendant-lamp-brass-grey-clear-glass-10430778")],
    ["pendant-sinnerlig", "SINNERLIG pendant lamp, bamboo/handmade, 50 cm", 60, 2, ["scandi", "country"], "wide woven bamboo dome pendant light", "#C79A5E", ikea("sinnerlig-pendant-lamp-bamboo-handmade-70311697")],
    ["pendant-akterspring", "AKTERSPRING pendant lamp, opal glass/brass-plated, 73 cm", 50, 2, ["midcentury", "minimal"], "brass bar pendant light with opal white glass globes", "#C2A05F", ikea("akterspring-pendant-lamp-opal-white-glass-brass-plated-80577880")],
    ["pendant-agunnaryd", "AGUNNARYD pendant lamp with 3 lamps, black, 122 cm", 70, 2, ["industrial"], "black pendant bar with three metal shades in a row", "#222222", ikea("agunnaryd-pendant-lamp-with-3-lamps-black-30342163")],
    ["pendant-stockholm", "STOCKHOLM 2025 pendant lamp, glass/brass-plated, 54 cm", 119, 3, ["midcentury", "minimal", "country", "scandi", "industrial"], "statement glass and brass pendant light", "#D8C08C", ikea("stockholm-2025-pendant-lamp-glass-brass-plated-90585950")],
  ]),

  ...rows("floorLamp", "ikea", "2026-11-22", [
    ["lamp-lersta", "LERSTA floor lamp, aluminium", 19, 1, ["industrial", "minimal"], "slim aluminium reading floor lamp", "#B9BABB", ikea("lersta-floor-reading-lamp-aluminium-chrome-effect-60110901")],
    ["lamp-ringsta", "RINGSTA / SKAFTET floor lamp, white/brass", 39, 1, ["country", "midcentury"], "brass floor lamp with a white fabric shade", "#C4A25E", ikea("ringsta-skaftet-floor-lamp-white-brass-s99387413")],
    ["lamp-lauters", "LAUTERS floor lamp, ash/white", 50, 2, ["scandi", "country"], "ash wood tripod floor lamp with a white fabric shade", "#D9BE97", ikea("lauters-floor-lamp-ash-white-40405046")],
    ["lamp-arstid", "ÅRSTID floor lamp, brass/white", 50, 2, ["midcentury", "country"], "slim brass floor lamp with a white pleated-look shade", "#C2A05F", ikea("arstid-floor-lamp-brass-white-40321320")],
    ["lamp-skottorp", "SKOTTORP / SKAFTET arched floor lamp, light grey", 75, 3, ["industrial", "minimal"], "arched floor lamp with a light grey drum shade", "#BDBBB6", ikea("skottorp-skaftet-floor-lamp-arched-light-grey-s19387544")],
    ["lamp-simrishamn", "SIMRISHAMN floor lamp, chrome/opal glass", 80, 3, ["midcentury", "scandi", "country"], "chrome floor lamp with opal white glass globes", "#D5D6D7", ikea("simrishamn-floor-lamp-chrome-plated-opal-white-glass-50437768")],
  ]),

  ...rows("curtains", "ikea", "2026-12-26", [
    ["curtain-ginstmott", "GINSTMOTT curtains, 1 pair, beige, 145x250 cm", 22, 1, ["scandi", "minimal", "country", "industrial", "midcentury"], "full-length plain beige curtains", "#D3C6B0", ikea("ginstmott-curtains-1-pair-beige-with-heading-tape-80597171")],
    ["curtain-korgmott", "KORGMOTT block-out curtains, 1 pair, beige, 145x250 cm", 49, 2, ["minimal", "industrial"], "full-length beige block-out curtains", "#CBBDA6", ikea("korgmott-block-out-curtains-1-pair-beige-with-heading-tape-40597154")],
    ["curtain-sanela", "SANELA velvet curtains, 1 pair, light beige, 140x250 cm", 59, 2, ["midcentury", "country"], "full-length light beige velvet curtains", "#CFC0A7", ikea("sanela-curtains-1-pair-light-beige-with-heading-tape-40589880")],
  ]),
  ...rows("curtains", "ikea", "2026-10-19", [
    ["curtain-dytag", "DYTÅG linen curtains, 1 pair, white, 145x250 cm", 69, 3, ["scandi", "country", "minimal", "midcentury", "industrial"], "full-length soft white linen curtains", "#EFEBE1", ikea("dytag-curtains-1-pair-white-with-heading-tape-00466715")],
  ]),

  ...rows("bookcase", "ikea", "2026-12-20", [
    ["book-baggebo", "BAGGEBO bookcase, white, 50x25x160 cm", 25, 1, ["industrial", "minimal"], "slim white bookcase", "#EFEFEC", ikea("baggebo-bookcase-white-20436713")],
    ["book-billy", "BILLY bookcase, white, 80x28x202 cm", 55, 1, ["scandi", "minimal", "country", "midcentury"], "tall simple white bookcase", "#F1F1EE", ikea("billy-bookcase-white-00263850")],
    ["book-skruvby", "SKRUVBY bookcase, black-blue, 60x140 cm", 69, 2, ["industrial", "midcentury"], "black-blue bookcase with raised legs", "#2F3A46", ikea("skruvby-bookcase-black-blue-20520354")],
    ["book-hemnes", "HEMNES bookcase, white stain/light brown, 90x197 cm", 165, 3, ["country", "scandi"], "tall white-stained pine bookcase with light brown top", "#EDE7DA", ikea("hemnes-bookcase-white-stain-light-brown-60413502")],
    ["book-lommarp", "LOMMARP bookcase, dark blue-green, 65x199 cm", 179, 3, ["midcentury", "industrial"], "tall dark blue-green bookcase with panelled sides", "#34474B", ikea("lommarp-bookcase-dark-blue-green-40415465")],
  ]),

  ...rows("bed", "ikea", "2026-12-16", [
    ["bed-neiden", "NEIDEN double bed frame, pine/Luröy", 89, 1, ["scandi", "country"], "simple natural pine double bed frame", "#D9B682", ikea("neiden-bed-frame-pine-luroey-s79248611")],
    ["bed-slattum", "SLATTUM upholstered double bed frame, Vissle dark grey", 119, 1, ["industrial", "minimal"], "low upholstered double bed in dark grey fabric", "#515255", ikea("slattum-upholstered-bed-frame-vissle-dark-grey-50571257")],
    ["bed-radmanso", "RÅDMANSÖ double bed frame, brown walnut effect/Luröy", 229, 2, ["midcentury"], "walnut-effect double bed with a low headboard and slim legs", "#6B4A31", ikea("radmansoe-bed-frame-brown-walnut-effect-luroey-s79598647")],
    ["bed-ramnefjall", "RAMNEFJÄLL upholstered double bed, Kilanda light beige/Luröy", 279, 2, ["scandi", "country", "minimal"], "upholstered double bed with a padded light beige headboard", "#D6CBB8", ikea("ramnefjaell-upholstered-bed-frame-kilanda-light-beige-luroey-s49560212")],
    ["bed-tonstad", "TONSTAD double bed frame, oak veneer/Lönset", 399, 3, ["scandi", "midcentury", "minimal", "industrial"], "oak double bed with a panelled headboard", "#BF9565", ikea("tonstad-bed-frame-oak-veneer-loenset-s39577717")],
  ]),

  ...rows("bedside", "ikea", "2026-12-17", [
    ["bedside-kronoren", "KRONÖREN bedside table, pine", 15, 1, ["scandi", "country"], "small natural pine bedside table", "#D9B682", ikea("kronoeren-bedside-table-pine-00610807")],
    ["bedside-knarrevik", "KNARREVIK bedside table, black", 9, 1, ["industrial", "minimal"], "small black metal bedside table", "#242424", ikea("knarrevik-bedside-table-black-00576318")],
    ["bedside-radmanso", "RÅDMANSÖ bedside table, brown walnut effect", 69, 2, ["midcentury"], "walnut-effect bedside table on slim legs", "#6B4A31", ikea("radmansoe-bedside-table-brown-walnut-effect-80593597")],
    ["bedside-nordkisa", "NORDKISA bedside table, bamboo", 69, 2, ["scandi", "minimal"], "bamboo bedside table with a sliding slatted door", "#CFA76C", ikea("nordkisa-bedside-table-bamboo-60447677")],
    ["bedside-hemnes", "HEMNES bedside table, grey-green/light brown", 55, 2, ["country"], "grey-green painted pine bedside table with a light brown top", "#8A9384", ikea("hemnes-bedside-table-grey-green-light-brown-stained-50610739")],
    ["bedside-tonstad", "TONSTAD bedside table, oak veneer", 110, 3, ["scandi", "midcentury", "minimal", "industrial"], "oak bedside table with panelled drawers", "#BF9565", ikea("tonstad-bedside-table-oak-veneer-80489322")],
  ]),

  ...rows("wardrobe", "ikea", "2026-11-26", [
    ["wardrobe-kleppstad", "KLEPPSTAD wardrobe with 3 doors, white, 117 cm", 129, 1, ["scandi", "minimal"], "plain white three-door wardrobe", "#F0F0ED", ikea("kleppstad-wardrobe-with-3-doors-white-00441758")],
    ["wardrobe-rakkestad", "RAKKESTAD wardrobe with 3 doors, black-brown, 117 cm", 179, 1, ["industrial", "midcentury"], "black-brown three-door wardrobe", "#33291F", ikea("rakkestad-wardrobe-with-3-doors-black-brown-70453762")],
    ["wardrobe-gullaberg", "GULLABERG wardrobe, white, 128 cm", 299, 2, ["country"], "white traditional panelled wardrobe", "#EFEDE6", ikea("gullaberg-wardrobe-white-80609904")],
    ["wardrobe-pax-forsand", "PAX / FORSAND wardrobe, white, 200 cm", 382, 2, ["minimal", "scandi", "midcentury"], "wide flat-fronted white fitted-look wardrobe", "#F2F2EF", ikea("pax-forsand-wardrobe-white-white-s89503173")],
    ["wardrobe-pax-grey", "PAX / FORSAND wardrobe, dark grey, 250 cm", 556, 3, ["industrial"], "wide flat-fronted dark grey fitted-look wardrobe", "#4B4C4E", ikea("pax-forsand-wardrobe-dark-grey-dark-grey-s29502727")],
    ["wardrobe-pax-grimo", "PAX / GRIMO wardrobe, white, 235 cm", 679, 3, ["country", "minimal", "scandi"], "wide white fitted-look wardrobe with panelled doors", "#F0EFEA", ikea("pax-grimo-wardrobe-combination-white-white-white-s79607294")],
  ]),

  ...rows("diningTable", "ikea", "2026-11-30", [
    ["table-sandsberg", "SANDSBERG table, black, 110x67 cm", 39, 1, ["industrial", "minimal"], "small plain black dining table", "#222222", ikea("sandsberg-table-black-s29420393")],
    ["table-pinntorp", "PINNTORP table, light brown/white stained pine, 125x75 cm", 129, 1, ["country"], "pine farmhouse table with a light brown top and white legs", "#C29B69", ikea("pinntorp-table-light-brown-stained-white-stained-pine-30529467")],
    ["table-lisabo", "LISABO table, ash veneer, 140x78 cm", 129, 1, ["scandi", "midcentury"], "pale ash dining table with rounded tapered legs", "#DCC19A", ikea("lisabo-table-ash-veneer-70294339")],
    ["table-skogsta", "SKOGSTA table, acacia/black, 160x81 cm", 299, 2, ["industrial", "country"], "solid acacia dining table with a black metal base", "#A3754A", ikea("skogsta-table-acacia-black-00452643")],
    ["table-tonstad", "TONSTAD extendable table, oak veneer, 140/196x85 cm", 299, 2, ["scandi", "minimal"], "oak dining table with rounded edges", "#BF9565", ikea("tonstad-extendable-table-oak-veneer-40593882")],
    ["table-tjarkil", "TJÄRKIL extendable table, black/walnut veneer, 180/290x100 cm", 499, 3, ["midcentury", "industrial"], "large walnut dining table with black legs", "#63422B", ikea("tjaerkil-extendable-table-black-walnut-veneer-70630454")],
    ["table-stockholm", "STOCKHOLM 2025 table, oak veneer, 230x90 cm", 599, 3, ["scandi", "minimal", "country"], "long oak dining table with sculpted legs", "#C39B6B", ikea("stockholm-2025-table-oak-veneer-oak-veneer-s79579984")],
  ]),

  ...rows("diningChair", "ikea", "2026-12-24", [
    ["chair-sandsberg", "SANDSBERG chair, anthracite", 20, 1, ["industrial", "minimal"], "anthracite metal-framed dining chairs", "#3A3B3D", ikea("sandsberg-chair-anthracite-remmarn-anthracite-90605260")],
    ["chair-hauga", "HAUGA chair, white", 30, 1, ["country"], "white spindle-back dining chairs", "#F0EEE8", ikea("hauga-chair-white-10576718")],
    ["chair-lisabo", "LISABO chair, ash", 50, 1, ["scandi", "midcentury"], "pale ash dining chairs with curved backs", "#DCC19A", ikea("lisabo-chair-ash-00457235")],
    ["chair-skogsta", "SKOGSTA chair, acacia", 60, 2, ["industrial", "country"], "solid acacia dining chairs", "#A3754A", ikea("skogsta-chair-acacia-70544866")],
    ["chair-tonstad", "TONSTAD chair, oak effect/Fridtuna light beige", 60, 2, ["scandi", "minimal", "midcentury"], "oak-effect dining chairs with light beige seats", "#CDB28B", ikea("tonstad-chair-oak-effect-fridtuna-light-beige-80594035")],
    ["chair-stockholm", "STOCKHOLM 2025 chair, oak/rattan", 125, 3, ["scandi", "midcentury", "country", "minimal", "industrial"], "oak dining chairs with woven rattan backs", "#C39B6B", ikea("stockholm-2025-chair-oak-rattan-90593785")],
  ]),

  ...rows("desk", "ikea", "2026-11-23", [
    ["desk-lagkapten", "LAGKAPTEN / ADILS desk, white stained oak effect/black, 120x60 cm", 40, 1, ["scandi", "industrial"], "pale oak-effect desk with slim black legs", "#D7C6AB", ikea("lagkapten-adils-desk-white-stained-oak-effect-black-s69416884")],
    ["desk-micke", "MICKE desk, white, 105x50 cm", 79, 1, ["minimal", "country", "midcentury"], "compact white desk with a drawer", "#F0F0ED", ikea("micke-desk-white-80213074")],
    ["desk-trotten", "TROTTEN desk, white, 160x80 cm", 109, 2, ["minimal"], "wide white desk with a metal frame", "#EFEFEC", ikea("trotten-desk-white-s79621921")],
    ["desk-mittzon", "MITTZON desk, walnut veneer/black, 160x80 cm", 190, 2, ["midcentury", "industrial"], "wide walnut desk with a black frame", "#63422B", ikea("mittzon-desk-walnut-veneer-black-s49513956")],
    ["desk-mullsjo", "MULLSJÖ desk, oak veneer, 135x70 cm", 199, 2, ["scandi", "country"], "oak desk with tapered legs", "#C39B6B", ikea("mullsjoe-desk-oak-veneer-30553240")],
    ["desk-tonstad", "TONSTAD desk, oak veneer, 140x75 cm", 199, 3, ["scandi", "minimal", "country", "midcentury", "industrial"], "oak desk with panelled drawers and rounded edges", "#BF9565", ikea("tonstad-desk-oak-veneer-30538198")],
  ]),

  ...rows("worktop", "ikea", "2026-12-26", [
    ["worktop-saljan-oak", "SÄLJAN worktop, oak effect laminate, 246 cm", 65, 1, ["scandi", "country"], "oak-effect laminate worktops", "#C09768", ikea("saeljan-worktop-oak-effect-laminate-80439209"), { by: "length", size: 2.46 }],
    ["worktop-saljan-dark", "SÄLJAN worktop, dark grey stone effect laminate, 246 cm", 65, 1, ["industrial", "minimal"], "dark grey stone-effect laminate worktops", "#4A4A4A", ikea("saeljan-worktop-dark-grey-stone-effect-laminate-30604334"), { by: "length", size: 2.46 }],
    ["worktop-ekbacken-marble", "EKBACKEN worktop, white marble effect laminate, 246 cm", 75, 2, ["minimal", "scandi", "country"], "white marble-effect laminate worktops", "#E9E7E3", ikea("ekbacken-worktop-white-marble-effect-laminate-60609033"), { by: "length", size: 2.46 }],
    ["worktop-ekbacken-walnut", "EKBACKEN worktop, brown walnut effect laminate, 246 cm", 75, 2, ["midcentury"], "walnut-effect laminate worktops", "#6B4A31", ikea("ekbacken-worktop-brown-walnut-effect-laminate-10442984"), { by: "length", size: 2.46 }],
    ["worktop-ekbacken-black", "EKBACKEN worktop, black laminate, 246 cm", 75, 2, ["industrial"], "matt black laminate worktops", "#1F1F1F", ikea("ekbacken-worktop-black-laminate-20589678"), { by: "length", size: 2.46 }],
  ]),

  ...rows("kitchenTap", "ikea", "2026-12-26", [
    ["ktap-lagan", "LAGAN single-lever kitchen mixer tap, chrome", 25, 1, ["minimal", "scandi", "country", "midcentury", "industrial"], "simple chrome kitchen mixer tap", "#C9CBCD", ikea("lagan-single-lever-kitchen-mixer-tap-chrome-plated-90085028")],
    ["ktap-almaren", "ÄLMAREN kitchen mixer tap, pull-out spout, stainless steel", 89, 2, ["minimal", "scandi", "country", "midcentury", "industrial"], "stainless steel kitchen mixer tap with a tall spout", "#A9ABAC", ikea("aelmaren-kitchen-mixer-tap-w-pull-out-spout-stainless-steel-colour-20428058")],
    ["ktap-majsjon", "MAJSJÖN kitchen mixer tap, pull-out spray, black", 159, 3, ["industrial", "minimal", "midcentury", "scandi", "country"], "matt black kitchen mixer tap with a tall spout", "#1F1F1F", ikea("majsjoen-kitchen-mixer-tap-pull-out-w-spray-black-60623878")],
  ]),

  ...rows("basinTap", "ikea", "2026-12-26", [
    ["btap-saljen", "SALJEN wash-basin mixer tap, black", 20, 1, ["industrial", "minimal"], "small matt black basin tap", "#1F1F1F", ikea("saljen-wash-basin-mixer-tap-black-60400321")],
    ["btap-pilkan", "PILKÅN wash-basin mixer tap, chrome", 35, 1, ["scandi", "country", "midcentury"], "chrome basin tap", "#C9CBCD", ikea("pilkan-wash-basin-mixer-tap-chrome-plated-80532858")],
    ["btap-sallsjon", "SALLSJÖN bathroom mixer tap, brass-colour", 60, 2, ["midcentury", "country", "scandi"], "brass-coloured basin tap", "#B9965A", ikea("sallsjoen-bathroom-mixer-tap-top-lever-brass-colour-80610399")],
    ["btap-hamnskar", "HAMNSKÄR wash-basin mixer tap, black", 99, 3, ["industrial", "minimal", "country", "scandi", "midcentury"], "traditional-style black basin tap", "#1F1F1F", ikea("hamnskaer-wash-basin-mixer-tap-black-10532692")],
  ]),

  ...rows("vanity", "victorianplumbing", "2026-12-26", [
    ["vanity-cove", "Cove White 550mm vanity unit with basin", 129.95, 1, ["minimal", "scandi"], "compact white floor-standing vanity unit with basin", "#F1F1EF", bath("cove-white-550mm-vanity-unit")],
    ["vanity-brooklyn-black", "Brooklyn 600mm Black vanity unit with basin", 189.95, 2, ["industrial"], "black wood-grain two-door vanity unit with white basin", "#2B2A29", bath("brooklyn-floor-standing-2-door-vanity-unit-hacienda-black-600mm")],
    ["vanity-milan-oak", "Milan Fluted 600mm Autumn Oak wall hung vanity unit", 289.95, 3, ["midcentury", "scandi", "minimal"], "wall-hung vanity unit with fluted oak drawer fronts and a white basin", "#A97C4F", bath("milan-fluted-600-mm-autumn-oak-2-drawer-wall-hung-vanity-unit")],
    ["vanity-chatsworth-blue", "Chatsworth Traditional Blue 560mm vanity unit", 299.95, 3, ["country"], "traditional panelled blue vanity unit with chrome handles and a white basin", "#3F556B", bath("chatsworth-traditional-blue-vanity-560mm-wide")],
  ]),

  ...rows("toilet", "victorianplumbing", "2026-12-26", [
    ["wc-metro", "Metro Rimless close coupled toilet, soft close seat", 159.95, 1, ["minimal", "scandi", "industrial", "midcentury"], "plain modern white close-coupled toilet", "#F4F4F2", bath("metro-modern-close-coupled-toilet-with-soft-close-seat")],
    ["wc-arezzo", "Arezzo back to wall rimless toilet, soft close seat", 199.95, 2, ["minimal", "scandi", "industrial", "midcentury"], "sleek white back-to-wall close-coupled toilet", "#F4F4F2", bath("arezzo-btw-close-coupled-toilet-with-soft-close-seat")],
    ["wc-chatsworth", "Chatsworth traditional close coupled toilet, chrome flush", 249.95, 3, ["country"], "traditional white close-coupled toilet with a chrome lever", "#F4F4F2", bath("chatsworth-close-coupled-traditional-toilet-soft-close-seat")],
  ]),

  ...rows("bath", "victorianplumbing", "2026-12-06", [
    ["bath-kent", "Kent single ended bath", 159.95, 1, ["minimal", "scandi", "industrial", "country", "midcentury"], "simple white built-in single-ended bath", "#F4F4F2", bath("kent-single-ended-bath")],
    ["bath-duke", "Duke 1695 roll top bath with chrome legs", 399.95, 2, ["country"], "white roll-top bath on chrome feet", "#F4F4F2", bath("duke-1695-double-ended-roll-top-bath-chrome-leg-set")],
    ["bath-milan-shower", "Milan 1700mm L-shaped shower bath with screen and panel", 299.95, 2, ["minimal", "scandi", "industrial", "midcentury"], "white L-shaped shower bath with a clear glass screen", "#F4F4F2", bath("l-shaped-shower-bath-1700mm-inc-fixed-screen-acrylic-panel")],
    ["bath-arezzo", "Arezzo freestanding bath with brushed brass waste", 549.95, 3, ["midcentury", "minimal", "scandi", "country", "industrial"], "curved white freestanding bath with a brushed brass waste", "#F4F4F2", bath("arezzo-freestanding-modern-bath-with-brushed-brass-waste")],
  ]),
];

const byId = new Map(products.map((p) => [p.id, p]));

export function getProduct(id: string): Product | undefined {
  return byId.get(id);
}

export function inCategory(category: Category): Product[] {
  return products.filter((p) => p.category === category);
}
