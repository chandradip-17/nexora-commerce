import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { bundleThemes } from "../src/lib/bundles.ts";
import { categories, colorSrc, cutoutSrc, gallerySrc, getProduct, products } from "../src/lib/catalog.ts";
import { inspirationSamples } from "../src/lib/visual.ts";

test("every image the catalog references exists on disk", () => {
  const paths = [
    ...products.flatMap((p) => [...p.colors.map((c) => colorSrc(p, c.image)), ...p.gallery.map((g) => gallerySrc(p, g)), cutoutSrc(p)]),
    ...categories.map((c) => c.image),
    ...inspirationSamples.map((s) => s.image),
  ].filter((p): p is string => Boolean(p));
  const missing = paths.filter((p) => !existsSync(`public${p}`));
  assert.deepEqual(missing, []);
});

test("catalog is well formed", () => {
  assert.ok(products.length >= 24);
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
  for (const p of products) {
    assert.ok(p.price > 0 && Number.isInteger(p.price), p.id);
    if (p.originalPrice) assert.ok(p.originalPrice > p.price, p.id);
    assert.ok(p.rating > 0 && p.rating <= 5, p.id);
    assert.equal(Object.keys(p.specs).length, 6, p.id);
    for (const id of p.pairsWith) assert.ok(getProduct(id), `${p.id} pairs with missing ${id}`);
  }
  for (const c of categories) assert.ok(products.filter((p) => p.category === c.slug).length >= 5, c.slug);
  for (const t of bundleThemes) for (const s of t.slots) for (const id of s.options) assert.ok(getProduct(id), id);
});
