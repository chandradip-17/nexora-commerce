import { getProduct, products } from "./catalog.ts";
import { formatPrice } from "./format.ts";
import type { Interest, Preferences, Product, Recommendation } from "./types.ts";

export interface Signals {
  preferences: Preferences;
  viewed: readonly string[];
  wishlist: readonly string[];
  cart: readonly string[];
}

export const INTEREST_TAGS: Record<Interest, string[]> = {
  work: ["work", "office", "desk", "setup", "laptop"],
  music: ["music", "audio", "studio"],
  travel: ["travel", "commute", "outdoor", "beach"],
  style: ["outerwear", "leather", "casual", "formal", "eyewear", "jewellery"],
  home: ["decor", "living room", "kitchen", "furniture", "lighting"],
  wellness: ["wellness", "skincare", "self care", "fitness", "relax", "health"],
};

const INTEREST_LABEL: Record<Interest, string> = {
  work: "your work setup",
  music: "your love of music",
  travel: "your travel plans",
  style: "your interest in style",
  home: "your home",
  wellness: "your wellness routine",
};

export const hasSignals = (s: Signals) =>
  s.preferences.aesthetics.length + s.preferences.interests.length + s.viewed.length + s.wishlist.length + s.cart.length > 0 ||
  s.preferences.budget > 0;

const overlap = (a: Product, b: Product) =>
  a.tags.filter((t) => b.tags.includes(t)).length + a.aesthetics.filter((t) => b.aesthetics.includes(t)).length * 1.5 + (a.category === b.category ? 1 : 0);

/**
 * Scores every product against what the shopper has told us and done.
 * The strongest contributing signal becomes the reason shown on the card,
 * so the label always describes the actual ranking.
 */
export function recommend(signals: Signals, limit = 8, exclude: readonly string[] = []): Recommendation[] {
  const { preferences, viewed, wishlist, cart } = signals;
  const skip = new Set([...exclude, ...cart, ...wishlist]);
  const results: Recommendation[] = [];

  for (const product of products) {
    if (skip.has(product.id) || product.stock === 0) continue;
    const parts: { score: number; reason: string }[] = [];

    for (const a of preferences.aesthetics) {
      if (product.aesthetics.includes(a)) parts.push({ score: product.aesthetics[0] === a ? 5 : 3.5, reason: `Matches your interest in ${a} design` });
    }
    for (const i of preferences.interests) {
      const n = product.tags.filter((t) => INTEREST_TAGS[i].includes(t)).length;
      if (n) parts.push({ score: 2.5 + n, reason: `Fits ${INTEREST_LABEL[i]}` });
    }
    const from = (ids: readonly string[], weight: number, phrase: (name: string) => string) => {
      for (const id of ids) {
        const source = getProduct(id);
        if (!source || id === product.id) continue;
        if (source.pairsWith.includes(product.id) || product.pairsWith.includes(id)) parts.push({ score: 5 * weight, reason: phrase(source.name) });
        else {
          const o = overlap(source, product);
          if (o >= 4) parts.push({ score: o * 0.6 * weight, reason: `Shares a style with ${source.name}` });
        }
      }
    };
    from(cart, 1.3, (n) => `Pairs with ${n} in your bag`);
    from(wishlist, 1.15, (n) => `Goes with ${n} on your wishlist`);
    from(viewed.slice(0, 6), 0.8, (n) => `Because you looked at ${n}`);

    let score = parts.reduce((s, p) => s + p.score, 0) + product.rating * 0.6;
    if (preferences.budget > 0) {
      if (product.price <= preferences.budget) {
        score += 2;
        parts.push({ score: 1, reason: `Within your ${formatPrice(preferences.budget)} budget` });
      } else score -= 6;
    }
    if (viewed.includes(product.id)) score -= 1.5;
    const top = parts.sort((a, b) => b.score - a.score)[0];
    results.push({ productId: product.id, score, reason: top?.reason ?? `Rated ${product.rating} by shoppers` });
  }

  // Keep variety: no more than two of a type, three of a category near the top.
  const sorted = results.sort((a, b) => b.score - a.score);
  const types = new Map<string, number>();
  const cats = new Map<string, number>();
  const picked: Recommendation[] = [];
  for (const r of sorted) {
    const p = getProduct(r.productId)!;
    if ((types.get(p.type) ?? 0) >= 1 || (cats.get(p.category) ?? 0) >= Math.ceil(limit / 2.5)) continue;
    types.set(p.type, (types.get(p.type) ?? 0) + 1);
    cats.set(p.category, (cats.get(p.category) ?? 0) + 1);
    picked.push(r);
    if (picked.length === limit) break;
  }
  return picked;
}

export function relatedTo(product: Product, limit = 4): Recommendation[] {
  return products
    .filter((p) => p.id !== product.id)
    .map((p) => {
      const paired = product.pairsWith.includes(p.id);
      const shared = product.tags.find((t) => p.tags.includes(t));
      const reason = paired
        ? `Pairs well with ${product.name}`
        : p.type === product.type
          ? `Another take on ${product.type}`
          : p.aesthetics[0] === product.aesthetics[0]
            ? `Same ${p.aesthetics[0]} character`
            : shared ? `Also good for ${shared}` : `From ${p.category}`;
      return { productId: p.id, reason, score: overlap(product, p) + (paired ? 8 : 0) + (p.type === product.type ? 4 : 0) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
