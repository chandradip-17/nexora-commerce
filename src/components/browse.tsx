"use client";

import clsx from "clsx";
import { SlidersHorizontal, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useOptimistic, useState, useTransition } from "react";
import { categories, maxPrice, products } from "@/lib/catalog";
import { formatPrice, plural } from "@/lib/format";
import { bestColor, isEmptyQuery, parseQuery, searchCatalog, sortProducts, type SortKey } from "@/lib/search";
import { useStore } from "@/lib/store";
import type { CategorySlug, ColorFamily } from "@/lib/types";
import { Spark } from "./brand";
import { ProductCard } from "./product-card";
import { describeQuery } from "./search-overlay";
import { Sheet } from "./sheet";
import { Button, Chip, EmptyState, IconButton } from "./ui";

const PRICE_STEPS = [1000, 2000, 3000, 5000, 8000, 12000, 20000, Math.ceil(maxPrice / 1000) * 1000];
const FAMILY_HEX: Record<ColorFamily, string> = {
  black: "#1f1f21", white: "#fbfaf7", grey: "#9a9ba0", beige: "#d9c8ab", brown: "#7a5236", red: "#a83232", orange: "#d07a45",
  yellow: "#e2be4c", green: "#5d8062", blue: "#3b5b94", purple: "#8a72d8", pink: "#e2a9ae", gold: "#c9a45c",
};
const SORTS: Record<SortKey, string> = { relevance: "Best match", "price-asc": "Price, low to high", "price-desc": "Price, high to low", rating: "Highest rated", newest: "Newest first" };

/**
 * Product grid with filters held in the URL, so back, refresh and sharing all work.
 * `category` locks the shelf to one category. `mode="search"` reads ?q= as a sentence.
 */
export function Browse({ category, mode = "shop" }: { category?: CategorySlug; mode?: "shop" | "search" }) {
  const address = useSearchParams().toString();
  // Filters respond on click; the address catches up a moment later.
  const [query, setQuery] = useOptimistic(address);
  const params = useMemo(() => new URLSearchParams(query), [query]);
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [sheet, setSheet] = useState(false);
  const { openAssistant, rememberSearch } = useStore.getState();

  const q = params.get("q") ?? "";
  const colors = (params.get("color")?.split(",").filter((c) => c in FAMILY_HEX) ?? []) as ColorFamily[];
  const cats = (category ? [category] : (params.get("category")?.split(",").filter((c) => categories.some((x) => x.slug === c)) ?? [])) as CategorySlug[];
  const max = Number(params.get("max")) || 0;
  const min = Number(params.get("min")) || 0;
  const sort = (params.get("sort") && params.get("sort")! in SORTS ? params.get("sort") : "relevance") as SortKey;
  const stockOnly = params.get("stock") === "1";

  const [text, setText] = useState(q);
  const [seenQ, setSeenQ] = useState(q);
  if (seenQ !== q) { setSeenQ(q); setText(q); }
  const typed = useDeferredValue(mode === "shop" ? text : q);

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) { if (v) next.set(k, v); else next.delete(k); }
    startTransition(() => {
      setQuery(next.toString());
      router.replace(`${window.location.pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
    });
  };

  // Keep the address in step with the search box once typing pauses.
  useEffect(() => {
    if (text === q) return;
    const timer = setTimeout(() => update({ q: text.trim() || null }), 350);
    return () => clearTimeout(timer);
  }, [text]);
  useEffect(() => { if (mode === "search" && q) rememberSearch(q); }, [mode, q, rememberSearch]);

  const parsed = useMemo(() => parseQuery(typed), [typed]);
  const results = useMemo(() => {
    const base = typed.trim() && !isEmptyQuery(parsed) ? searchCatalog(parsed).map((h) => h.product) : typed.trim() ? [] : products;
    const list = base.filter((p) =>
      (!cats.length || cats.includes(p.category)) && (!colors.length || p.colors.some((c) => colors.includes(c.family))) &&
      (!max || p.price <= max) && (!min || p.price >= min) && (!stockOnly || p.stock > 0));
    return sort === "relevance" ? list : sortProducts(list, sort);
  }, [typed, parsed, params, category]);

  const count = (cats.length && !category ? 1 : 0) + (colors.length ? 1 : 0) + (max || min ? 1 : 0) + (stockOnly ? 1 : 0);
  const clear = () => { if (mode === "shop") setText(""); update({ color: null, category: null, max: null, min: null, stock: null, ...(mode === "shop" ? { q: null } : {}) }); };
  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(",") || null;
  const families = (Object.keys(FAMILY_HEX) as ColorFamily[]).filter((f) => products.some((p) => (!category || p.category === category) && p.colors.some((c) => c.family === f)));
  const understood = describeQuery(parsed);
  const lit = [...colors, ...parsed.colors];

  const filters = (
    <div className="space-y-9">
      {!category && (
        <fieldset>
          <legend className="mb-3 font-semibold">Category</legend>
          <div className="space-y-0.5">
            {categories.map((c) => (
              <label key={c.slug} className="flex min-h-10 cursor-pointer items-center gap-3">
                <input type="checkbox" checked={cats.includes(c.slug)} onChange={() => update({ category: flip(cats, c.slug) })} className="size-4.5 accent-ink" />
                <span className="flex-1">{c.name}</span>
                <span className="text-sm text-muted tabular-nums">{products.filter((p) => p.category === c.slug).length}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="mb-3 font-semibold">Price</legend>
        <div className="grid grid-cols-2 gap-2.5">
          <label className="text-sm text-muted">From
            <select aria-label="Lowest price" className="field mt-1 text-ink" value={min || ""} onChange={(e) => update({ min: e.target.value || null })}>
              <option value="">Any</option>
              {PRICE_STEPS.slice(0, -1).filter((v) => !max || v < max).map((v) => <option key={v} value={v}>{formatPrice(v)}</option>)}
            </select>
          </label>
          <label className="text-sm text-muted">To
            <select aria-label="Highest price" className="field mt-1 text-ink" value={max || ""} onChange={(e) => update({ max: e.target.value || null })}>
              <option value="">Any</option>
              {PRICE_STEPS.filter((v) => v > min).map((v) => <option key={v} value={v}>{formatPrice(v)}</option>)}
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-semibold">Colour</legend>
        <div className="flex flex-wrap gap-1">
          {families.map((f) => (
            <button key={f} type="button" aria-pressed={colors.includes(f)} aria-label={f} title={f[0].toUpperCase() + f.slice(1)} onClick={() => update({ color: flip(colors, f) })} className="grid size-10 place-items-center rounded-full focus-visible:rounded-full">
              <span className={clsx("size-7 rounded-full border border-ink/15 ring-offset-2 ring-offset-paper transition-shadow", colors.includes(f) && "ring-2 ring-ink")} style={{ backgroundColor: FAMILY_HEX[f] }} />
            </button>
          ))}
        </div>
      </fieldset>
      <label className="flex min-h-10 cursor-pointer items-center gap-3">
        <input type="checkbox" checked={stockOnly} onChange={() => update({ stock: stockOnly ? null : "1" })} className="size-4.5 accent-ink" />
        In stock only
      </label>
    </div>
  );

  return (
    <div className="wrap pb-24">
      {mode === "search" && understood.length > 0 && (
        <p className="mb-8 flex flex-wrap items-center gap-2">
          <Spark className="text-violet" /><span className="mr-1 text-muted">Understood as</span>
          {understood.map((u) => <span key={u} className="rounded-full bg-lavender px-3.5 py-1.5 font-semibold text-violet-deep">{u}</span>)}
        </p>
      )}
      <div className="grid gap-x-12 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside aria-label="Filters" className="hidden lg:block"><div className="no-scrollbar sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-1 pb-4">{filters}</div></aside>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            {mode === "shop" && (
              <div className="min-w-52 flex-1">
                <label htmlFor="shop-search" className="sr-only">Search this shelf</label>
                <input id="shop-search" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search by name, colour or price" className="field rounded-full! px-5!" />
              </div>
            )}
            <Button variant="outline" className="min-h-12 lg:hidden" onClick={() => setSheet(true)}><SlidersHorizontal className="size-4" />Filters{count > 0 && ` (${count})`}</Button>
            <label className="flex items-center gap-3 max-sm:flex-1">
              <span className="text-muted max-md:sr-only">Sort by</span>
              <select value={sort} onChange={(e) => update({ sort: e.target.value === "relevance" ? null : e.target.value })} className="field w-auto rounded-full! pr-3! pl-4! max-sm:w-full">
                {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-5 mb-7 flex min-h-10 flex-wrap items-center gap-2.5">
            <p role="status" className="mr-2 font-semibold tabular-nums">{plural(results.length, "result")}</p>
            {!category && cats.map((c) => <Chip key={c} onClick={() => update({ category: flip(cats, c) })}>{categories.find((x) => x.slug === c)!.name}<X className="size-3.5" aria-label="Remove" /></Chip>)}
            {colors.map((c) => <Chip key={c} className="capitalize" onClick={() => update({ color: flip(colors, c) })}>{c}<X className="size-3.5" aria-label="Remove" /></Chip>)}
            {(min > 0 || max > 0) && <Chip onClick={() => update({ min: null, max: null })}>{min && max ? `${formatPrice(min)} to ${formatPrice(max)}` : max ? `Under ${formatPrice(max)}` : `Over ${formatPrice(min)}`}<X className="size-3.5" aria-label="Remove" /></Chip>}
            {(count > 0 || (mode === "shop" && text)) && <button type="button" onClick={clear} className="min-h-10 font-medium underline underline-offset-4 hover:text-violet-deep">Clear all</button>}
          </div>
          {results.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:gap-x-6 lg:gap-y-14 xl:grid-cols-3">
              {results.map((p, i) => <ProductCard key={`${p.id}-${lit.join()}`} product={p} color={lit.length ? bestColor(p, lit).image : undefined} priority={i < 3} sizes="(min-width: 1280px) 24vw, (min-width: 1024px) 34vw, 46vw" />)}
            </div>
          ) : (
            <EmptyState title="Nothing fits all of that" text={count ? "Loosen a filter or two, or hand it to the assistant and let it find the nearest thing we stock." : "Try a product, a colour or a price. The assistant can also suggest the nearest thing we stock."}>
              {count > 0 && <Button onClick={clear}>Clear filters</Button>}
              <Button variant="ai" onClick={() => openAssistant(typed.trim() || "Help me find something")}><Spark />Ask NEXORA AI</Button>
            </EmptyState>
          )}
        </div>
      </div>
      <Sheet open={sheet} onClose={() => setSheet(false)} label="Filters" className="max-w-sm">
        <div className="flex items-center justify-between px-5 pt-5 pb-3"><h2 className="text-title">Filters</h2><IconButton label="Close filters" onClick={() => setSheet(false)}><X className="size-5" /></IconButton></div>
        <div className="flex-1 overflow-y-auto px-5 py-3">{filters}</div>
        <div className="flex gap-2.5 border-t border-rule p-5"><Button variant="outline" size="lg" onClick={clear}>Clear</Button><Button size="lg" className="flex-1" onClick={() => setSheet(false)}>Show {plural(results.length, "result")}</Button></div>
      </Sheet>
    </div>
  );
}
