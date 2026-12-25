import { getProduct, products } from "./catalog.ts";
import type { Preferences, Product } from "./types.ts";

export interface BundleSlot {
  label: string;
  /** Why this slot belongs in the set. */
  why: string;
  options: string[];
}

export interface BundleTheme {
  id: string;
  name: string;
  line: string;
  keywords: string[];
  plate: Product["plate"];
  defaultBudget: number;
  slots: BundleSlot[];
}

/** Codes are validated by the same pricing function the order API uses. */
export const BUNDLE_CODE = "SETUP12";

export const bundleThemes: BundleTheme[] = [
  {
    id: "quiet-desk",
    name: "The quiet desk",
    line: "A calm place to do your best work",
    keywords: ["desk", "work", "office", "workspace", "wfh", "study", "setup", "programmer", "coding"],
    plate: "lavender",
    defaultBudget: 18000,
    slots: [
      { label: "Type", why: "Quiet tactile keys, compact footprint", options: ["slate-84"] },
      { label: "Light", why: "Lights the desk, not the screen", options: ["arc-lamp"] },
      { label: "Point", why: "Silent clicks in the same matte finish", options: ["glide-mouse"] },
      { label: "Focus", why: "Closes the door on background noise", options: ["halo-over-ear", "monolith-studio", "tempo-wired", "pebble-buds"] },
      { label: "Soften", why: "Something green to rest your eyes on", options: ["bloom-planter", "amphora-vase", "quiet-clock"] },
    ],
  },
  {
    id: "weekend-away",
    name: "The weekend away",
    line: "One bag, two nights, nothing forgotten",
    keywords: ["travel", "trip", "weekend", "holiday", "vacation", "beach", "outdoor", "commute"],
    plate: "sand",
    defaultBudget: 16000,
    slots: [
      { label: "Carry", why: "Eighteen litres is right for two nights", options: ["drift-backpack", "heritage-rucksack"] },
      { label: "Shade", why: "Polarised for water and highways", options: ["round-sunglasses"] },
      { label: "Sip", why: "Slides into the side pocket", options: ["trail-flask"] },
      { label: "Listen", why: "Packs small, plays all weekend", options: ["pebble-buds", "grid-speaker", "halo-over-ear"] },
      { label: "Layer", why: "Warm evening, light bag", options: ["studio-sweatshirt", "ember-bomber", "coast-poncho"] },
    ],
  },
  {
    id: "slow-sunday",
    name: "The slow Sunday",
    line: "Warm light, warm cup, phone in a drawer",
    keywords: ["relax", "sunday", "cozy", "cosy", "self care", "wellness", "calm", "evening", "spa"],
    plate: "blush",
    defaultBudget: 9000,
    slots: [
      { label: "Glow", why: "Fig and cedar for forty hours", options: ["pour-candle"] },
      { label: "Pour", why: "The big cup is a proper mug", options: ["stone-cups"] },
      { label: "Soak", why: "Real botanicals, no perfume cloud", options: ["botanic-soap"] },
      { label: "Restore", why: "Four drops, then nothing else to do", options: ["dew-serum", "glow-drops"] },
      { label: "Sink in", why: "For the nap you will pretend not to take", options: ["cloud-cushion", "studio-sweatshirt"] },
    ],
  },
  {
    id: "good-gift",
    name: "The good gift",
    line: "Looks considered, because it is",
    keywords: ["gift", "present", "birthday", "anniversary", "wedding", "diwali", "him", "her"],
    plate: "sage",
    defaultBudget: 12000,
    slots: [
      { label: "The one", why: "Comes in its own gift box", options: ["meridian-watch", "amber-parfum", "fold-wallet"] },
      { label: "The everyday", why: "Used daily, remembered often", options: ["fold-wallet", "trail-flask", "ink-pen"] },
      { label: "The home", why: "Fills the room, not the shelf", options: ["pour-candle", "amphora-vase", "stone-cups"] },
      { label: "The treat", why: "A small luxury to finish", options: ["botanic-soap", "dew-serum", "glow-drops"] },
    ],
  },
  {
    id: "moving-body",
    name: "The moving body",
    line: "Everything between the alarm and the shower",
    keywords: ["fitness", "gym", "yoga", "workout", "running", "exercise", "health"],
    plate: "mist",
    defaultBudget: 18000,
    slots: [
      { label: "Ground", why: "Six millimetres of kindness to knees", options: ["stretch-mat"] },
      { label: "Track", why: "Heart rate and GPS without the nagging", options: ["orbit-watch"] },
      { label: "Hydrate", why: "Still cold after the cool-down", options: ["trail-flask"] },
      { label: "Pace", why: "Open fit, so you hear the road", options: ["pebble-buds", "grid-speaker"] },
      { label: "Reset", why: "The good part of the shower", options: ["botanic-soap"] },
    ],
  },
];

export const getTheme = (id?: string | null) => bundleThemes.find((t) => t.id === id);
export const themeForText = (text: string) => {
  const t = text.toLowerCase();
  return bundleThemes
    .map((theme) => ({ theme, n: theme.keywords.filter((k) => new RegExp(`\\b${k}\\b`).test(t)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)[0]?.theme;
};

export interface BundleItem {
  slot: BundleSlot;
  product: Product;
}
export interface BuiltBundle {
  theme: BundleTheme;
  items: BundleItem[];
  total: number;
  /** Slots left out because the budget could not hold them. */
  skipped: BundleSlot[];
}

const preferenceScore = (p: Product, prefs?: Preferences) =>
  p.rating + (prefs ? p.aesthetics.filter((a) => prefs.aesthetics.includes(a)).length * 2 : 0);

/** All other in-stock products that could sit in a slot, for the swap menu. */
export function slotOptions(slot: BundleSlot): Product[] {
  const listed = slot.options.map(getProduct).filter((p): p is Product => Boolean(p && p.stock > 0));
  if (listed.length > 1) return listed;
  const anchor = listed[0];
  if (!anchor) return [];
  const similar = products
    .filter((p) => p.id !== anchor.id && p.stock > 0 && (p.type === anchor.type || (p.category === anchor.category && p.tags.filter((t) => anchor.tags.includes(t)).length >= 3)))
    .slice(0, 3);
  return [anchor, ...similar];
}

/**
 * Picks one product per slot. Starts from the best match in every slot, then
 * trades down (and finally drops slots from the end) until it fits the budget.
 */
export function buildBundle(theme: BundleTheme, budget = theme.defaultBudget, prefs?: Preferences): BuiltBundle {
  const used = new Set<string>();
  const items: BundleItem[] = [];
  for (const slot of theme.slots) {
    const pick = slot.options
      .map(getProduct)
      .filter((p): p is Product => Boolean(p && p.stock > 0 && !used.has(p.id)))
      .map((p, i) => ({ p, s: preferenceScore(p, prefs) - i * 0.6 }))
      .sort((a, b) => b.s - a.s)[0]?.p;
    if (pick) {
      used.add(pick.id);
      items.push({ slot, product: pick });
    }
  }
  const sum = () => items.reduce((n, i) => n + i.product.price, 0);
  const skipped: BundleSlot[] = [];
  while (sum() > budget && items.length) {
    let best: { index: number; product: Product; saving: number } | undefined;
    items.forEach((item, index) => {
      for (const id of item.slot.options) {
        const p = getProduct(id);
        if (!p || p.stock === 0 || items.some((i) => i.product.id === id)) continue;
        const saving = item.product.price - p.price;
        if (saving > 0 && (!best || saving > best.saving)) best = { index, product: p, saving };
      }
    });
    if (best) items[best.index] = { ...items[best.index], product: best.product };
    else if (items.length > 2) {
      const priciest = items.reduce((m, i, k) => (i.product.price > items[m].product.price ? k : m), 0);
      const overBy = sum() - budget;
      const enough = items.map((i, k) => ({ k, price: i.product.price })).filter((x) => x.price >= overBy).sort((a, b) => a.price - b.price)[0];
      skipped.push(items.splice(enough?.k ?? priciest, 1)[0].slot);
    } else break;
  }
  return { theme, items, total: sum(), skipped };
}
