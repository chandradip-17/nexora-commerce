import { buildBundle, themeForText } from "../bundles.ts";
import { categoryName, getProduct, getProducts, products } from "../catalog.ts";
import { formatCount, formatPrice } from "../format.ts";
import { policies, type PolicyKey } from "../policies.ts";
import { recommend } from "../recommend.ts";
import { bestColor, isEmptyQuery, parseQuery, searchCatalog, type ParsedQuery } from "../search.ts";
import type { Aesthetic, Interest, Preferences, Product } from "../types.ts";
import type { AssistantContext, AssistantProduct, AssistantReply, AssistantState } from "./types.ts";

/** First words that are distinctive enough to name a product on their own. */
const ALIASES = new Set(["halo", "monolith", "tempo", "pebble", "slate", "glide", "orbit", "alder", "solis", "meridian", "drift", "atelier", "harbour", "amphora"]);

export function findNamedProducts(text: string): Product[] {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9&]+/g, " ")} `;
  return products
    .map((p) => {
      const words = p.name.toLowerCase().split(" ");
      const full = t.indexOf(` ${words.join(" ")} `);
      const pair = words.length > 2 ? t.indexOf(` ${words.slice(0, 2).join(" ")} `) : -1;
      const alias = ALIASES.has(words[0]) ? t.indexOf(` ${words[0]} `) : -1;
      return { p, at: [full, pair, alias].filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? -1 };
    })
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map((x) => x.p);
}

const join = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

export function explain(p: Product, q: ParsedQuery): string {
  const color = q.colors.length ? p.colors.find((c) => q.colors.includes(c.family)) : undefined;
  const aesthetic = q.aesthetics.find((a) => p.aesthetics.includes(a));
  const term = q.terms.find((t) => p.tags.some((tag) => tag.startsWith(t)));
  const bits: string[] = [];
  if (color) bits.push(`comes in ${color.name}`);
  if (aesthetic) bits.push(`${aesthetic} by design`);
  if (term) bits.push(`good for ${p.tags.find((tag) => tag.startsWith(term))}`);
  if (q.giftable) bits.push(p.features.find((f) => /gift box|case/i.test(f))?.toLowerCase() ?? "easy to give");
  if (q.maxPrice !== undefined) {
    const spare = q.maxPrice - p.price;
    bits.push(spare === 0 ? "right on your limit" : `${formatPrice(spare)} under your limit`);
  }
  if (bits.length < 2) bits.push(`rated ${p.rating} by ${formatCount(p.reviewCount)} shoppers`);
  const line = bits.slice(0, 3).join(", ");
  return line[0].toUpperCase() + line.slice(1);
}

function describe(q: ParsedQuery): string {
  const noun = q.types.length ? (q.types.length > 2 ? "pieces" : q.types.join(" and ")) : q.giftable ? "gifts" : q.category ? `${categoryName(q.category).toLowerCase()} pieces` : "pieces";
  const adjectives = [...(q.premium ? ["premium"] : []), ...q.aesthetics, ...q.colors.slice(0, 2)].join(", ");
  const price =
    q.minPrice !== undefined && q.maxPrice !== undefined ? ` between ${formatPrice(q.minPrice)} and ${formatPrice(q.maxPrice)}`
    : q.maxPrice !== undefined ? ` under ${formatPrice(q.maxPrice)}`
    : q.minPrice !== undefined ? ` over ${formatPrice(q.minPrice)}` : "";
  return `${adjectives ? `${adjectives} ` : ""}${noun}${price}`;
}

/** Compares on facts in the catalog only. */
export function comparisonSummary(items: Product[]): string {
  const cheapest = [...items].sort((a, b) => a.price - b.price)[0];
  const best = [...items].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)[0];
  const lines: string[] = [];
  const priciest = [...items].sort((a, b) => b.price - a.price)[0];
  if (priciest.price !== cheapest.price) lines.push(`${cheapest.name} costs ${formatPrice(priciest.price - cheapest.price)} less than ${priciest.name}.`);
  const key = ["Battery", "Weight", "Material", "Capacity", "Size"].find((k) => items.every((p) => p.specs[k]) && new Set(items.map((p) => p.specs[k])).size > 1);
  if (key) lines.push(`On ${key.toLowerCase()}: ${join(items.map((p) => `${p.name} ${p.specs[key].replace(/^None/, "none")}`))}.`);
  if (best.id === cheapest.id) lines.push(`${best.name} is also the best rated at ${best.rating}, so it is my pick unless you want what the other adds: ${priciest.features[0].toLowerCase()}.`);
  else lines.push(`${best.name} rates higher at ${best.rating}. Choose it for ${best.features[0].toLowerCase()}, or ${cheapest.name} for ${cheapest.features[0].toLowerCase()} and the lower price.`);
  return lines.join(" ");
}

const preferencesOf = (c: AssistantContext): Preferences => ({ aesthetics: c.aesthetics as Aesthetic[], interests: c.interests as Interest[], budget: c.budget });

const ordinals: [RegExp, number][] = [[/\b(first|1st)\b/, 0], [/\b(second|2nd)\b/, 1], [/\b(third|3rd)\b/, 2], [/\b(fourth|4th)\b/, 3], [/\blast\b/, -1]];

export function pointedAt(text: string, lastIds: string[]): string[] {
  if (/\b(all|everything|whole|set|both|these|those|them)\b/.test(text)) return lastIds;
  const hits = ordinals.filter(([re]) => re.test(text)).map(([, i]) => lastIds.at(i)).filter((x): x is string => Boolean(x));
  return hits.length ? hits : lastIds.slice(0, 1);
}

/**
 * Rule-based assistant used in demo mode and whenever the model is unreachable.
 * It only ever speaks from the catalog, so it cannot invent a product or price.
 */
export function localAssistant(message: string, context: AssistantContext, state: AssistantState): AssistantReply {
  const text = message.toLowerCase().trim();
  const q = parseQuery(message);
  const named = findNamedProducts(message);

  const reply = (partial: Partial<AssistantReply> & { text: string }): AssistantReply => {
    const shown = partial.products?.map((p) => p.id) ?? [];
    return { mode: "demo", products: [], layout: "list", followUps: [], ...partial, state: partial.state ?? { lastQuery: state.lastQuery, lastIds: shown.length ? shown : state.lastIds } };
  };
  const card = (p: Product, reason: string, families = q.colors): AssistantProduct => ({ id: p.id, color: bestColor(p, families).image, reason });

  // Greeting or help
  if (/^(hi|hello|hey|namaste|yo|good (morning|evening|afternoon))\b[\s!.]*(there|nexora)?[\s!.]*$/.test(text) || /\b(what can you do|help me|who are you)\b/.test(text) && isEmptyQuery(q)) {
    return reply({
      text: "Hello. Tell me what you need in your own words: a budget, a colour, a mood, a person you are buying for. I can also compare products, build a full setup, or match things to your wishlist.",
      followUps: ["Find me a premium gift under ₹5,000", "Recommend a minimalist desk setup", "Black headphones under ₹8,000"],
    });
  }
  if (/^(thanks|thank you|great|perfect|cool|ok(ay)?|nice)\b[\s!.]*$/.test(text)) {
    return reply({ text: "Glad that helped. Your picks stay here if you want to come back to them.", followUps: ["Show me something that goes with these", "What discount codes work?"] });
  }

  // Put something in the bag
  if (/\b(add|put|buy)\b/.test(text) && /\b(bag|cart|basket|add|buy)\b/.test(text) && (named.length || (state.lastIds.length && /\b(it|this|that|these|those|them|both|all|everything|first|second|third|fourth|last|1st|2nd|3rd|one|set)\b/.test(text)))) {
    const ids = (named.length ? named.map((p) => p.id) : pointedAt(text, state.lastIds)).filter((id) => (getProduct(id)?.stock ?? 0) > 0);
    if (ids.length) {
      const items = getProducts(ids);
      return reply({
        text: `Done. ${join(items.map((p) => p.name))} ${items.length > 1 ? "are" : "is"} in your bag, ${formatPrice(items.reduce((s, p) => s + p.price, 0))} before any discount.`,
        addToCart: ids,
        followUps: ["What goes with that?", "What discount codes work?", "How long is delivery?"],
        state: { lastQuery: state.lastQuery, lastIds: ids },
      });
    }
  }

  // Compare
  if (/\b(compare|comparison|versus|vs|difference between|which (one )?is better|better one)\b/.test(text)) {
    let items = named;
    if (items.length < 2 && !q.types.length && state.lastIds.length >= 2) items = getProducts(state.lastIds.slice(0, /\bthree\b/.test(text) ? 3 : 2));
    if (items.length < 2) items = searchCatalog({ ...q, terms: [] }).filter((h) => q.types.length || q.category).map((h) => h.product).slice(0, /\bthree\b/.test(text) ? 3 : 2);
    items = items.slice(0, 3);
    if (items.length >= 2) {
      return reply({
        text: comparisonSummary(items),
        layout: "comparison",
        products: items.map((p) => card(p, `${p.features[0]}, rated ${p.rating}`)),
        followUps: ["Add the first one to my bag", "Show me cheaper options", `What goes with ${items[0].name}?`],
        state: { lastQuery: items[0].type, lastIds: items.map((p) => p.id) },
      });
    }
    return reply({ text: "Tell me which two or three you are weighing up, by name or by type. For example, compare Halo and Monolith.", followUps: ["Compare Halo and Monolith", "Compare your two backpacks"] });
  }

  // Wishlist matching
  if (/\bwish ?list\b/.test(text)) {
    if (!context.wishlist.length) {
      return reply({ text: "Your wishlist is empty, so I have nothing to match yet. Tap the heart on anything you like and ask me again. Meanwhile, here is what I would start with.", products: recommend({ preferences: preferencesOf(context), viewed: context.viewed, wishlist: [], cart: context.cart }, 3).map((r) => ({ id: r.productId, reason: r.reason })) });
    }
    const recs = recommend({ preferences: { aesthetics: [], interests: [], budget: q.maxPrice ?? 0 }, viewed: [], wishlist: context.wishlist, cart: [] }, 4, context.cart);
    return reply({
      text: `You saved ${join(getProducts(context.wishlist).slice(0, 3).map((p) => p.name))}. These sit well beside ${context.wishlist.length > 1 ? "them" : "it"}.`,
      products: recs.map((r) => ({ id: r.productId, reason: r.reason })),
      followUps: ["Only show ones under ₹3,000", "Compare the first two"],
      state: { lastQuery: "wishlist", lastIds: recs.map((r) => r.productId) },
    });
  }

  // Store policies
  const policy = ([
    ["returns", /\b(return|returns|refund|exchange)\b/], ["discounts", /\b(discount|coupon|promo|code|codes|offer|offers)\b/],
    ["shipping", /\b(shipping|delivery|deliver|ship|arrive)\b/], ["payment", /\b(payment|pay|upi|cod|cash on delivery|credit card)\b/],
  ] as [PolicyKey, RegExp][]).find(([, re]) => re.test(text));
  if (policy && !q.types.length) return reply({ text: policies[policy[0]].text, followUps: ["Recommend something under ₹3,000", "What are your best-rated pieces?"] });

  // Things that go with a product
  if (/\b(goes? with|go well with|pairs? with|match(es)? (with )?|complement)/.test(text)) {
    const anchor = named[0] ?? getProduct(state.lastIds[0] ?? context.cart.at(-1) ?? "");
    if (anchor) {
      const pairs = getProducts(anchor.pairsWith).filter((p) => q.maxPrice === undefined || p.price <= q.maxPrice);
      if (pairs.length) return reply({ text: `With ${anchor.name} I would look at ${join(pairs.map((p) => p.name))}.`, products: pairs.map((p) => card(p, p.tagline)), followUps: ["Add them all to my bag", `Tell me more about ${pairs[0].name}`] });
    }
  }

  // A question about one product
  if (named.length && named.length < 3) {
    const [p] = named;
    const spec = Object.entries(p.specs).find(([k]) => text.includes(k.toLowerCase()));
    const stock = p.stock === 0 ? "It is out of stock right now." : p.stock < 10 ? `Only ${p.stock} left.` : "It is in stock.";
    return reply({
      text: spec ? `${p.name}: ${spec[0].toLowerCase()} is ${spec[1]}. ${stock}` : `${p.name} is ${formatPrice(p.price)}. ${p.description} ${stock}`,
      products: named.map((n) => card(n, n.tagline)),
      followUps: [`What goes with ${p.name}?`, "Add it to my bag", "Show me cheaper options"],
      state: { lastQuery: p.type, lastIds: named.map((n) => n.id) },
    });
  }

  // Whole setups
  const theme = themeForText(message);
  if (theme && !q.types.length && !q.giftable && /\b(setup|set up|set|bundle|kit|everything|essentials|pack|outfit|complete|ideas?)\b/.test(text)) {
    const prefs = { ...preferencesOf(context), aesthetics: q.aesthetics.length ? q.aesthetics : preferencesOf(context).aesthetics };
    const bundle = buildBundle(theme, q.maxPrice, prefs);
    return reply({
      text: `Here is ${theme.name.toLowerCase()}: ${bundle.items.length} pieces for ${formatPrice(bundle.total)}${q.maxPrice ? `, inside your ${formatPrice(q.maxPrice)}` : ""}. Code SETUP12 takes 12% off three or more different items.`,
      layout: "bundle",
      bundleTheme: theme.id,
      products: bundle.items.map((i) => card(i.product, i.slot.why)),
      followUps: ["Add the whole set to my bag", `Make it under ${formatPrice(Math.max(5000, Math.round((bundle.total * 0.7) / 1000) * 1000))}`, "Swap in something bolder"],
      state: { lastQuery: `${theme.keywords[0]} setup`, lastIds: bundle.items.map((i) => i.product.id) },
    });
  }

  // Refinements of the previous request
  let query = q;
  let refined = false;
  const wantsCheaper = /\b(cheaper|less expensive|lower price|more affordable|budget friendly)\b/.test(text);
  const wantsPricier = /\b(more expensive|nicer|better quality|upgrade|splurge)\b/.test(text);
  if (state.lastQuery && !q.types.length && !q.category && !q.giftable && (wantsCheaper || wantsPricier || !q.terms.length || /\b(only|instead|make it|swap|what about|how about)\b/.test(text))) {
    const prevTheme = themeForText(state.lastQuery);
    if (/setup/.test(state.lastQuery) && prevTheme && !wantsCheaper) return localAssistant(`${message} ${state.lastQuery}`, context, { lastIds: state.lastIds });
    const prev = parseQuery(state.lastQuery === "wishlist" ? "" : state.lastQuery);
    query = {
      ...prev, ...q,
      types: prev.types, colors: q.colors.length ? q.colors : prev.colors, aesthetics: q.aesthetics.length ? q.aesthetics : prev.aesthetics,
      category: prev.category, giftable: prev.giftable, premium: q.premium ?? prev.premium,
      minPrice: q.minPrice ?? (q.maxPrice === undefined ? prev.minPrice : undefined), maxPrice: q.maxPrice ?? prev.maxPrice,
      terms: prev.terms,
    };
    const shown = getProducts(state.lastIds).map((p) => p.price);
    if (wantsCheaper && q.maxPrice === undefined && shown.length) { query.maxPrice = Math.min(...shown) - 1; query.minPrice = undefined; }
    if (wantsPricier && q.minPrice === undefined && shown.length) { query.minPrice = Math.max(...shown) + 1; query.maxPrice = undefined; }
    refined = true;
  }

  if (isEmptyQuery(query) && !/\b(recommend|suggest|show|best|popular|trending|surprise|gift|something)\b/.test(text)) {
    return reply({
      text: "I can help with anything in the NEXORA catalog, but I did not catch a product, colour, budget or mood in that. Try one of these, or tell me who it is for.",
      followUps: ["Warm lighting for a small room", "A gift for someone who travels", "White sneakers under ₹5,000"],
    });
  }

  if (isEmptyQuery(query)) {
    const recs = recommend({ preferences: { ...preferencesOf(context) }, viewed: context.viewed, wishlist: context.wishlist, cart: context.cart }, 4);
    return reply({ text: "Based on what you have looked at and saved, I would start here.", products: recs.map((r) => ({ id: r.productId, reason: r.reason })), followUps: ["Only show ones under ₹3,000", "Something bolder"] });
  }

  const asText = [query.premium && "premium", ...query.aesthetics, ...query.colors, ...query.types, query.category, query.giftable && "gift", ...query.terms, query.minPrice !== undefined && query.maxPrice !== undefined ? `between ${query.minPrice} and ${query.maxPrice}` : query.maxPrice !== undefined ? `under ${query.maxPrice}` : query.minPrice !== undefined ? `over ${query.minPrice}` : ""].filter(Boolean).join(" ");
  let hits = searchCatalog(query);
  if (hits.length) {
    // One of each type first, so a gift request is not four candles.
    if (!query.types.length) {
      const seen = new Set<string>();
      hits = [...hits.filter((h) => !seen.has(h.product.type) && seen.add(h.product.type)), ...hits.filter((h) => h.product !== hits.find((x) => x.product.type === h.product.type)?.product)];
    }
    const top = hits.slice(0, 4).map((h) => h.product);
    const n = hits.length;
    const followUps = [
      top.length > 1 ? "Compare the first two" : `What goes with ${top[0].name}?`,
      query.giftable ? "They love to travel" : query.maxPrice ? "Show me something nicer" : "Show me cheaper options",
      "Add the first one to my bag",
    ];
    return reply({
      text: `${refined ? "Narrowed down. " : ""}${n === 1 ? `One match for ${describe(query)}.` : `${n} matches for ${describe(query)}. ${n > 4 ? "These four fit best." : "Here they are, best fit first."}`}${query.giftable && !refined ? " Who is it for? I can narrow it to someone who works from home, travels, or likes a slow evening." : ""}`,
      products: top.map((p) => card(p, explain(p, query), query.colors)),
      followUps,
      state: { lastQuery: asText, lastIds: top.map((p) => p.id) },
    });
  }

  // Nothing fits. Say which condition failed and offer the nearest thing.
  const relax: [string, ParsedQuery][] = [
    ["budget", { ...query, maxPrice: undefined, minPrice: undefined }],
    ["colour", { ...query, colors: [] }],
    ["colour and budget", { ...query, colors: [], maxPrice: undefined, minPrice: undefined }],
  ];
  for (const [what, relaxed] of relax) {
    if (isEmptyQuery(relaxed)) continue;
    const near = searchCatalog(relaxed).sort((a, b) => (what.includes("budget") ? a.product.price - b.product.price : 0)).slice(0, 3);
    if (near.length) {
      return reply({
        text: `Nothing in the catalog is exactly ${describe(query)}. If you can move on ${what}, ${near.length === 1 ? "this is the closest" : "these are the closest"}.`,
        products: near.map((h) => card(h.product, `${formatPrice(h.product.price)}, ${h.product.tagline.toLowerCase()}`, query.colors)),
        followUps: ["Show me something else", "What are your best-rated pieces?"],
        state: { lastQuery: asText, lastIds: near.map((h) => h.product.id) },
      });
    }
  }
  return reply({ text: `We do not carry anything like that yet. The catalog covers electronics, fashion, accessories, home, and beauty and wellness.`, followUps: ["What are your best-rated pieces?", "Find me a gift under ₹2,000"] });
}
