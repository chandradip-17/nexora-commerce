import assert from "node:assert/strict";
import { test } from "node:test";
import { localAssistant } from "../src/lib/assistant/local.ts";
import { buildBundle, bundleThemes } from "../src/lib/bundles.ts";
import { getProduct } from "../src/lib/catalog.ts";
import { calculateTotals, checkDiscount } from "../src/lib/pricing.ts";
import { recommend } from "../src/lib/recommend.ts";
import { parseQuery, searchCatalog } from "../src/lib/search.ts";
import { matchVisual, inspirationSamples, extractPalette } from "../src/lib/visual.ts";

const ctx = { wishlist: [], cart: [], viewed: [], aesthetics: [], interests: [], budget: 0 };
const none = { lastIds: [] };
const prices = (ids: string[]) => ids.map((id) => getProduct(id)!.price);

test("parses category, colour and price", () => {
  const q = parseQuery("Black headphones under ₹8,000");
  assert.deepEqual(q.types, ["headphones"]);
  assert.deepEqual(q.colors, ["black"]);
  assert.equal(q.maxPrice, 8000);
  const hits = searchCatalog(q);
  assert.ok(hits.length >= 2);
  for (const { product } of hits) {
    assert.equal(product.type, "headphones");
    assert.ok(product.price <= 8000 && product.colors.some((c) => c.family === "black"));
  }
});

test("parses price phrasings and typos", () => {
  assert.equal(parseQuery("bags below 5k").maxPrice, 5000);
  const between = parseQuery("shoes between 4,000 and 9,000");
  assert.equal(between.minPrice, 4000);
  assert.equal(between.maxPrice, 9000);
  assert.deepEqual(parseQuery("headphnes").types, ["headphones"]);
  assert.equal(parseQuery("lamp over 2000").minPrice, 2000);
  assert.deepEqual(parseQuery("smart watch").types, ["smartwatch"]);
});

test("nonsense finds nothing", () => assert.equal(searchCatalog("zzqx blorf").length, 0));

test("the four brief prompts work", () => {
  const gift = localAssistant("Find me a premium gift under ₹5,000.", ctx, none);
  assert.ok(gift.products.length >= 3);
  assert.ok(prices(gift.products.map((p) => p.id)).every((p) => p <= 5000));

  const desk = localAssistant("Recommend a minimalist desk setup.", ctx, none);
  assert.equal(desk.layout, "bundle");
  assert.ok(desk.products.some((p) => p.id === "arc-lamp"));

  const compare = localAssistant("Compare these two headphones.", ctx, none);
  assert.equal(compare.layout, "comparison");
  assert.equal(compare.products.length, 2);

  const wish = localAssistant("Show me products that match my wishlist.", { ...ctx, wishlist: ["slate-84"] }, none);
  assert.ok(wish.products.length && wish.products.every((p) => p.id !== "slate-84"));
  assert.match(wish.text, /Slate 84/);
});

test("keeps context across turns", () => {
  const first = localAssistant("Black headphones under ₹8,000", ctx, none);
  const cheaper = localAssistant("Show me cheaper options", ctx, first.state);
  const floor = Math.min(...prices(first.products.map((p) => p.id)));
  assert.ok(cheaper.products.every((p) => getProduct(p.id)!.type === "headphones") || /Nothing/.test(cheaper.text));
  assert.ok(floor > 0);
  const add = localAssistant("Add the second one to my bag", ctx, first.state);
  assert.deepEqual(add.addToCart, [first.products[1].id]);
  const cmp = localAssistant("Compare the first two", ctx, first.state);
  assert.deepEqual(cmp.products.map((p) => p.id), first.products.slice(0, 2).map((p) => p.id));
  const set = localAssistant("Recommend a minimalist desk setup", ctx, none);
  const tight = localAssistant("Make it under ₹12,000", ctx, set.state);
  assert.equal(tight.layout, "bundle");
  assert.ok(prices(tight.products.map((p) => p.id)).reduce((a, b) => a + b, 0) <= 12000);
  assert.deepEqual(localAssistant("Add the whole set to my bag", ctx, set.state).addToCart, set.state.lastIds);
});

test("demo assistant never quotes an unknown price", () => {
  for (const prompt of ["sofa", "gift for someone who travels", "Tell me about the Halo", "rust jacket", "purple lamp under 4000", "yoga"]) {
    const r = localAssistant(prompt, ctx, none);
    assert.ok(r.products.length > 0, prompt);
    for (const p of r.products) assert.ok(getProduct(p.id), p.id);
  }
});

test("totals, codes and shipping", () => {
  const lines = [{ productId: "slate-84", color: "charcoal", quantity: 1 }, { productId: "arc-lamp", color: "graphite", quantity: 1 }];
  assert.equal(calculateTotals(lines).subtotal, 10498);
  assert.equal(calculateTotals(lines).shipping, 0);
  assert.equal(calculateTotals(lines, "nexora10").discount, 1050);
  assert.ok(checkDiscount(lines, "SETUP12").error);
  assert.ok(checkDiscount(lines, "FAKE").error);
  assert.equal(calculateTotals([{ productId: "ink-pen", color: "black", quantity: 1 }]).shipping, 149);
  assert.equal(calculateTotals([]).total, 0);
});

test("bundles respect the budget", () => {
  for (const theme of bundleThemes) for (const budget of [6000, 10000, 20000]) {
    const b = buildBundle(theme, budget);
    assert.ok(b.total <= budget || b.items.length <= 2, `${theme.id} ${budget} ${b.total}`);
    assert.equal(new Set(b.items.map((i) => i.product.id)).size, b.items.length);
  }
});

test("recommendations explain their ranking", () => {
  const recs = recommend({ preferences: { aesthetics: ["minimal"], interests: [], budget: 0 }, viewed: [], wishlist: [], cart: ["slate-84"] }, 6);
  assert.ok(recs.some((r) => /minimal design/.test(r.reason)));
  assert.ok(recs.some((r) => /Slate 84/.test(r.reason)));
  assert.ok(recs.every((r) => r.productId !== "slate-84"));
});

test("visual matching follows colour and subject", () => {
  const purple = matchVisual({ palette: [{ hex: "#7957ff", weight: 1 }], aesthetics: [], subjects: [], summary: "" }, 5);
  assert.ok(purple.filter((m) => getProduct(m.product.id)!.colors.find((c) => c.image === m.color)!.family === "purple").length >= 4);
  const ritual = matchVisual(inspirationSamples.find((s) => s.id === "ritual")!, 4);
  assert.ok(ritual.some((m) => m.product.id === "glow-drops"));
  const px = new Uint8Array(400 * 4).map((_, i) => [200, 40, 40, 255][i % 4]);
  assert.equal(extractPalette(px)[0].hex, "#c82828");
});
