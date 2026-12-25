import { products } from "./catalog.ts";
import type { Aesthetic, CategorySlug, ColorFamily, Product } from "./types.ts";

export type SortKey = "relevance" | "price-asc" | "price-desc" | "rating" | "newest";

export interface ParsedQuery {
  raw: string;
  category?: CategorySlug;
  types: string[];
  colors: ColorFamily[];
  aesthetics: Aesthetic[];
  minPrice?: number;
  maxPrice?: number;
  giftable?: boolean;
  premium?: boolean;
  sort?: SortKey;
  /** Remaining meaningful words. */
  terms: string[];
}

const CATEGORY_WORDS: Record<CategorySlug, string[]> = {
  electronics: ["electronics", "electronic", "gadget", "gadgets", "tech", "audio"],
  fashion: ["fashion", "clothes", "clothing", "wardrobe", "outfit", "apparel", "wear"],
  accessories: ["accessories", "accessory"],
  home: ["home", "decor", "furniture", "homeware", "lifestyle"],
  beauty: ["beauty", "skincare", "wellness", "cosmetics", "grooming"],
};

/** Shopper words mapped to catalog product types. */
export const TYPE_WORDS: Record<string, string[]> = {
  headphones: ["headphone", "headphones", "headset", "cans"],
  earbuds: ["earbud", "earbuds", "earphone", "earphones", "buds", "tws"],
  speaker: ["speaker", "speakers"],
  keyboard: ["keyboard", "keyboards"],
  mouse: ["mouse", "mice"],
  smartwatch: ["smartwatch", "smartwatches"],
  watch: ["watch", "watches"],
  jacket: ["jacket", "jackets", "bomber", "coat"],
  "t-shirt": ["tee", "tees", "tshirt", "tshirts", "t-shirt", "t-shirts"],
  shirt: ["shirt", "shirts"],
  boots: ["boot", "boots"],
  sneakers: ["sneaker", "sneakers", "trainers"],
  sweatshirt: ["sweatshirt", "sweatshirts", "sweater", "jumper", "hoodie", "crewneck"],
  poncho: ["poncho", "shawl"],
  sunglasses: ["sunglasses", "sunglass", "shades", "eyewear"],
  wallet: ["wallet", "wallets"],
  backpack: ["backpack", "backpacks", "rucksack"],
  handbag: ["handbag", "handbags", "tote", "purse"],
  cap: ["cap", "caps", "hat"],
  lamp: ["lamp", "lamps", "lights", "lighting", "pendant"],
  chair: ["chair", "chairs"],
  sofa: ["sofa", "couch"],
  vase: ["vase", "vases"],
  cups: ["cup", "cups", "mug", "mugs"],
  candle: ["candle", "candles"],
  clock: ["clock", "clocks"],
  plant: ["plant", "plants", "succulent", "planter"],
  cushion: ["cushion", "cushions", "pillow", "pillows"],
  pen: ["pen", "pens"],
  "face oil": ["oil"],
  serum: ["serum", "serums"],
  perfume: ["perfume", "perfumes", "parfum", "fragrance", "scent", "cologne"],
  soap: ["soap", "soaps"],
  "yoga mat": ["yoga", "mat"],
  bottle: ["bottle", "bottles", "flask"],
};

/** Words that cover more than one type. */
const TYPE_GROUPS: Record<string, string[]> = {
  shoes: ["boots", "sneakers"],
  shoe: ["boots", "sneakers"],
  footwear: ["boots", "sneakers"],
  bag: ["backpack", "handbag"],
  bags: ["backpack", "handbag"],
  watch: ["watch", "smartwatch"],
  watches: ["watch", "smartwatch"],
  serum: ["serum", "face oil"],
};

const COLOR_WORDS: Record<ColorFamily, string[]> = {
  black: ["black", "charcoal", "graphite", "onyx", "dark"],
  white: ["white", "ivory", "chalk"],
  grey: ["grey", "gray", "silver", "stone"],
  beige: ["beige", "sand", "cream", "oat", "tan", "neutral"],
  brown: ["brown", "chestnut", "cognac", "tan"],
  red: ["red", "maroon", "burgundy", "oxblood", "bordeaux"],
  orange: ["orange", "rust", "terracotta", "clay", "coral", "apricot"],
  yellow: ["yellow", "mustard"],
  green: ["green", "olive", "sage", "moss", "mint", "forest"],
  blue: ["blue", "navy", "indigo", "midnight", "aqua", "teal"],
  purple: ["purple", "violet", "lavender", "lilac", "plum"],
  pink: ["pink", "rose", "blush"],
  gold: ["gold", "golden"],
};

const AESTHETIC_WORDS: Record<Aesthetic, string[]> = {
  minimal: ["minimal", "minimalist", "minimalistic", "simple", "clean", "sleek", "understated"],
  warm: ["warm", "cozy", "cosy", "earthy"],
  bold: ["bold", "statement", "colourful", "colorful", "vibrant"],
  classic: ["classic", "timeless", "vintage", "heritage", "elegant"],
  technical: ["technical", "techy", "modern"],
  natural: ["natural", "organic", "rustic", "handmade", "sustainable"],
};

const STOP = new Set(
  "a an and are as at be best but by can could do does find for from get give good got have help i in is it like looking me my need nice of on or please recommend recommendation show some something suggest than that the them these this to under want with would you your below above over between less more max maximum around upto up within budget rs inr rupees item items product products thing things any what which who buy shop shopping one two three set pair new great top im i'm it's let's us we our all any anything go goes going there about into not no only just also them their his her him she he they those did done make makes match matches matching compare versus vs cheaper cheapest expensive".split(" "),
);

const invert = (map: Record<string, string[]>) => {
  const out = new Map<string, string[]>();
  for (const [key, words] of Object.entries(map)) for (const w of words) out.set(w, [...(out.get(w) ?? []), key]);
  return out;
};
const typeIndex = invert(TYPE_WORDS);
for (const [w, types] of Object.entries(TYPE_GROUPS)) typeIndex.set(w, types);
const colorIndex = invert(COLOR_WORDS);
const categoryIndex = invert(CATEGORY_WORDS);
const aestheticIndex = invert(AESTHETIC_WORDS);
const tagIndex = new Set(products.flatMap((p) => p.tags.filter((t) => !t.includes(" "))));
const vocabulary = [...new Set([...typeIndex.keys(), ...colorIndex.keys(), ...categoryIndex.keys(), ...aestheticIndex.keys(), ...tagIndex])];

/** True when a and b differ by one edit, counting a swapped pair as one. */
function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (a.slice(i + 1) === b.slice(i + 1)) return true;
  if (a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)) return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

const nameWords = new Set(products.flatMap((p) => p.name.toLowerCase().split(/[^a-z0-9]+/)));

function correct(word: string): string {
  if (word.length < 5 || STOP.has(word) || vocabulary.includes(word) || nameWords.has(word)) return word;
  return vocabulary.find((v) => v.length >= 4 && withinOneEdit(word, v)) ?? word;
}

const NUM = String.raw`(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakh)?`;
const toNumber = (n: string, unit?: string) => {
  const value = Number.parseFloat(n.replace(/,/g, ""));
  return Math.round(value * (unit === "lakh" ? 100_000 : unit ? 1000 : 1));
};

export function parseQuery(input: string): ParsedQuery {
  const raw = input.trim().slice(0, 300);
  let text = raw.toLowerCase().replace(/[“”‘]/g, "'").replace(/’/g, "'");
  const query: ParsedQuery = { raw, types: [], colors: [], aesthetics: [], terms: [] };

  const take = (pattern: string, use: (m: RegExpMatchArray) => void) => {
    const match = text.match(new RegExp(pattern));
    if (match) {
      use(match);
      text = text.replace(match[0], " ");
    }
  };
  take(`(?:between|from)\\s+${NUM}\\s*(?:and|to|-)\\s*${NUM}`, (m) => {
    const [a, b] = [toNumber(m[1], m[2] ?? m[4]), toNumber(m[3], m[4])];
    query.minPrice = Math.min(a, b);
    query.maxPrice = Math.max(a, b);
  });
  take(`(?:under|below|less than|within|up to|upto|max(?:imum)?(?: of)?|at most|no more than|cheaper than|budget (?:of|is)?|<)\\s*${NUM}`, (m) => (query.maxPrice = toNumber(m[1], m[2])));
  take(`(?:over|above|more than|at least|min(?:imum)?(?: of)?|starting at|>)\\s*${NUM}`, (m) => (query.minPrice = toNumber(m[1], m[2])));
  take(`(?:around|about|roughly|near)\\s*${NUM}`, (m) => {
    const n = toNumber(m[1], m[2]);
    query.minPrice = Math.round(n * 0.7);
    query.maxPrice = Math.round(n * 1.2);
  });
  if (query.maxPrice === undefined && query.minPrice === undefined) {
    take(`(?:₹|rs\\.?|inr)\\s*(\\d[\\d,]*)\\s*(k)?|(\\d[\\d,]*)\\s*(?:budget|rupees)`, (m) => (query.maxPrice = toNumber(m[1] ?? m[3], m[2])));
  }

  if (/\bgifts?\b|\bpresents?\b/.test(text)) query.giftable = true;
  if (/\bpremium\b|\bluxury\b|\bhigh[- ]end\b/.test(text)) query.premium = true;
  if (/\bcheapest\b|\blowest price\b/.test(text)) query.sort = "price-asc";
  if (/\btop rated\b|\bbest rated\b|\bhighest rated\b/.test(text)) query.sort = "rating";
  text = text.replace(/\bgifts?\b|\bpresents?\b|\bpremium\b|\bluxury\b|\bhigh[- ]end\b|\btop rated\b|\brated\b|\bsmart watch(es)?\b/g, (m) =>
    m.startsWith("smart") ? "smartwatch" : " ",
  );

  const types = new Set<string>();
  const colors = new Set<ColorFamily>();
  const aesthetics = new Set<Aesthetic>();
  for (const token of text.split(/[^a-z0-9'-]+/).filter(Boolean)) {
    const word = correct(token.replace(/^[-']+|[-']+$|'s$/g, ""));
    if (!word) continue;
    const typeHit = typeIndex.get(word);
    const colorHit = colorIndex.get(word);
    const aestheticHit = aestheticIndex.get(word);
    const categoryHit = categoryIndex.get(word);
    if (typeHit) typeHit.forEach((t) => types.add(t));
    else if (colorHit) colorHit.forEach((c) => colors.add(c as ColorFamily));
    else if (aestheticHit) aestheticHit.forEach((a) => aesthetics.add(a as Aesthetic));
    else if (categoryHit && !query.category) query.category = categoryHit[0] as CategorySlug;
    else if (!STOP.has(word) && word.length > 1 && !/^\d+$/.test(word)) query.terms.push(word);
  }
  query.types = [...types];
  query.colors = [...colors];
  query.aesthetics = [...aesthetics];
  return query;
}

const haystacks = new Map(
  products.map((p) => [
    p.id,
    [p.name, p.type, p.tagline, p.description, ...p.tags, ...p.features, ...p.aesthetics, ...p.colors.map((c) => c.name)].join(" ").toLowerCase(),
  ]),
);

export interface SearchHit {
  product: Product;
  score: number;
}

export const isEmptyQuery = (q: ParsedQuery) =>
  !q.category && !q.types.length && !q.colors.length && !q.aesthetics.length && !q.terms.length &&
  q.minPrice === undefined && q.maxPrice === undefined && !q.giftable && !q.premium;

/** Category, type, colour and price are hard filters. Everything else ranks. */
export function searchCatalog(query: ParsedQuery | string, pool: readonly Product[] = products): SearchHit[] {
  const q = typeof query === "string" ? parseQuery(query) : query;
  const hits: SearchHit[] = [];
  for (const product of pool) {
    if (q.category && product.category !== q.category) continue;
    if (q.types.length && !q.types.includes(product.type)) continue;
    if (q.colors.length && !product.colors.some((c) => q.colors.includes(c.family))) continue;
    if (q.maxPrice !== undefined && product.price > q.maxPrice) continue;
    if (q.minPrice !== undefined && product.price < q.minPrice) continue;
    if (q.giftable && !product.giftable) continue;

    let score = product.rating;
    const hay = haystacks.get(product.id)!;
    const name = product.name.toLowerCase();
    let matched = 0;
    for (const term of q.terms) {
      if (name.split(/\s+/).some((w) => w.startsWith(term))) { score += 8; matched += 1; }
      else if (product.tags.some((t) => t === term || t.startsWith(term))) { score += 5; matched += 1; }
      else if (term.length > 2 && hay.includes(term)) { score += 2; matched += 1; }
    }
    if (q.terms.length && !matched && !q.types.length && !q.colors.length && !q.category && !q.aesthetics.length && !q.giftable) continue;
    const aestheticHits = q.aesthetics.filter((a) => product.aesthetics.includes(a)).length;
    if (q.aesthetics.length && !aestheticHits && !q.types.length && !q.giftable) continue;
    score += aestheticHits * 4;
    if (q.premium) score += (product.tags.includes("premium") ? 5 : 0) + Math.min(product.price / (q.maxPrice ?? 15000), 1) * 4;
    if (product.stock === 0) score -= 20;
    hits.push({ product, score });
  }
  return hits.sort((a, b) => sorters[q.sort ?? "relevance"](a.product, b.product) || b.score - a.score || b.product.reviewCount - a.product.reviewCount);
}

const sorters: Record<SortKey, (a: Product, b: Product) => number> = {
  relevance: () => 0,
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  newest: (a, b) => Number(b.isNew ?? false) - Number(a.isNew ?? false),
};
export const sortProducts = (list: readonly Product[], key: SortKey) => [...list].sort(sorters[key]);

/** Best colourway to show for a query, so "violet lamp" shows the violet one. */
export const bestColor = (p: Product, families: readonly ColorFamily[]) => p.colors.find((c) => families.includes(c.family)) ?? p.colors[0];
