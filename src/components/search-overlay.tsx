"use client";

import clsx from "clsx";
import { Clock, CornerDownLeft, Search, TrendingUp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { categories, colorSrc, getProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { bestColor, isEmptyQuery, parseQuery, searchCatalog, type ParsedQuery } from "@/lib/search";
import { useStore } from "@/lib/store";
import { Spark } from "./brand";
import { SafeImage, Thumb } from "./product-image";
import { Sheet } from "./sheet";
import { IconButton } from "./ui";

export const trendingSearches = ["Black headphones under ₹8,000", "Gifts under ₹3,000", "Minimal desk lamp", "Leather jacket", "Something for a slow Sunday"];

/** Plain-language summary of how a sentence was understood. */
export function describeQuery(q: ParsedQuery): string[] {
  return [
    ...q.colors.map((c) => c[0].toUpperCase() + c.slice(1)),
    ...q.types.map((t) => t[0].toUpperCase() + t.slice(1)),
    ...(q.category && !q.types.length ? [categories.find((c) => c.slug === q.category)!.name] : []),
    ...q.aesthetics.map((a) => `${a[0].toUpperCase()}${a.slice(1)} style`),
    ...(q.minPrice && q.maxPrice ? [`${formatPrice(q.minPrice)} to ${formatPrice(q.maxPrice)}`] : q.maxPrice ? [`Under ${formatPrice(q.maxPrice)}`] : q.minPrice ? [`Over ${formatPrice(q.minPrice)}`] : []),
    ...(q.giftable ? ["Good to give"] : []),
    ...(q.premium ? ["Premium"] : []),
  ];
}

export function SearchOverlay() {
  const open = useStore((s) => s.searchOpen);
  const set = useStore((s) => s.set);
  const close = () => set({ searchOpen: false });
  // A fresh palette each time, even when reopened during the closing animation.
  const [session, setSession] = useState({ open, id: 0 });
  if (session.open !== open) setSession({ open, id: session.id + (open ? 1 : 0) });
  return (
    <Sheet open={open} onClose={close} label="Search" side="center" className="max-w-3xl overflow-hidden md:my-0! md:mt-[7vh]!">
      <Palette key={session.id} close={close} />
    </Sheet>
  );
}

interface Option { key: string; run: () => void; node: ReactNode; label: string }

function Palette({ close }: { close: () => void }) {
  const router = useRouter();
  const seed = useStore((s) => s.searchSeed);
  const searches = useStore((s) => s.searches);
  const { rememberSearch, clearSearches, openAssistant } = useStore.getState();
  const [value, setValue] = useState(seed);
  const [active, setActive] = useState(-1);
  const query = useDeferredValue(value.trim());

  const parsed = useMemo(() => parseQuery(query), [query]);
  const hits = useMemo(() => (query ? searchCatalog(parsed).slice(0, 6) : []), [query, parsed]);
  const understood = describeQuery(parsed);

  const go = (href: string, remember?: string) => {
    if (remember) rememberSearch(remember);
    close();
    router.push(href);
  };
  const search = (q: string) => go(`/search?q=${encodeURIComponent(q)}`, q);

  const row = "flex w-full items-center gap-3.5 rounded-inner px-3 py-2 text-left";
  const groups: { title: string; action?: ReactNode; options: Option[] }[] = [];
  if (!query) {
    if (searches.length)
      groups.push({ title: "Recent", action: <button type="button" onClick={clearSearches} className="text-sm font-medium text-muted underline underline-offset-4 hover:text-ink">Clear</button>, options: searches.map((s) => ({ key: `r-${s}`, label: s, run: () => search(s), node: <><Clock className="size-4 text-muted" />{s}</> })) });
    groups.push({ title: "Trending", options: trendingSearches.map((s) => ({ key: `t-${s}`, label: s, run: () => search(s), node: <><TrendingUp className="size-4 text-muted" />{s}</> })) });
    groups.push({ title: "Categories", options: categories.map((c) => ({ key: c.slug, label: c.name, run: () => go(`/category/${c.slug}`), node: <><span className="relative size-10 overflow-hidden rounded-lg bg-plate-ivory"><SafeImage src={c.image} alt="" sizes="40px" /></span>{c.name}</> })) });
  } else {
    if (hits.length)
      groups.push({
        title: "Products",
        options: hits.map(({ product: p }) => {
          const color = bestColor(p, parsed.colors).image;
          return { key: p.id, label: p.name, run: () => go(`/product/${p.id}${color !== p.colors[0].image ? `?color=${color}` : ""}`, query), node: <><Thumb product={p} color={color} className="h-14 w-11.5 rounded-lg!" size="60px" /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.name}</span><span className="block truncate text-sm text-muted">{p.tagline}</span></span><span className="font-semibold tabular-nums">{formatPrice(p.price)}</span></> };
        }),
      });
    const lower = query.toLowerCase();
    const cats = categories.filter((c) => c.slug === parsed.category || c.name.toLowerCase().includes(lower) || hits.some((h) => h.product.category === c.slug)).slice(0, 2);
    groups.push({
      title: "Go further",
      options: [
        ...(hits.length ? [{ key: "all", label: `See all results for ${query}`, run: () => search(query), node: <><Search className="size-4" />See every result for “{query}”</> }] : []),
        ...cats.map((c) => ({ key: c.slug, label: c.name, run: () => go(`/category/${c.slug}`), node: <><span className="relative size-8 overflow-hidden rounded-lg bg-plate-ivory"><SafeImage src={c.image} alt="" sizes="32px" /></span>Browse {c.name}</> })),
        { key: "ai", label: `Ask NEXORA AI: ${query}`, run: () => { rememberSearch(query); openAssistant(query); }, node: <span className="flex items-center gap-3.5 text-violet-deep"><Spark />Ask NEXORA AI about “{query}”</span> },
      ],
    });
  }
  const flat = groups.flatMap((g) => g.options);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = e.key === "ArrowDown" ? (active + 1) % flat.length : (active <= 0 ? flat.length : active) - 1;
      setActive(next);
      document.getElementById(`search-option-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0) flat[active]?.run();
      else if (value.trim()) search(value.trim());
    }
  };

  let index = -1;
  return (
    <>
      <div className="flex items-center gap-3 border-b border-rule px-5 md:px-6">
        <Search className="size-5 shrink-0 text-muted" aria-hidden="true" />
        <input
          data-autofocus
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={active >= 0 ? `search-option-${active}` : undefined}
          aria-label="Search products"
          placeholder="Try “black headphones under ₹8,000”"
          value={value}
          onChange={(e) => { setValue(e.target.value); setActive(-1); }}
          onKeyDown={onKeyDown}
          autoComplete="off"
          spellCheck={false}
          className="min-h-18 w-full min-w-0 bg-transparent text-lg outline-none placeholder:text-gray focus-visible:outline-none md:text-xl"
        />
        <IconButton label="Close search" onClick={close}><X className="size-5" /></IconButton>
      </div>
      {query && !isEmptyQuery(parsed) && understood.length > 0 && (
        <p className="flex flex-wrap items-center gap-1.5 px-5 pt-4 text-sm md:px-6">
          <span className="mr-1 text-muted">Looking for</span>
          {understood.map((u) => <span key={u} className="rounded-full bg-lavender px-3 py-1 font-semibold text-violet-deep">{u}</span>)}
        </p>
      )}
      <div id="search-results" role="listbox" aria-label="Suggestions" className="max-h-[min(34rem,68dvh)] overflow-y-auto p-3 md:p-4">
        {query && !hits.length && (
          <p className="px-3 pt-3 pb-5 text-muted">Nothing in the store matches that. Try a product, a colour or a price, or let the assistant look.</p>
        )}
        {groups.map((g) => (
          <div key={g.title} role="group" aria-label={g.title} className="mb-3 last:mb-0">
            <div className="flex items-center justify-between px-3 py-1.5"><span className="text-sm text-muted" aria-hidden="true">{g.title}</span>{g.action}</div>
            {g.options.map((o) => {
              index += 1;
              const i = index;
              return (
                <button key={o.key} id={`search-option-${i}`} type="button" role="option" aria-selected={active === i} aria-label={o.label} tabIndex={-1} onMouseMove={() => active !== i && setActive(i)} onClick={o.run} className={clsx(row, active === i && "bg-ink/6")}>
                  {o.node}
                  {active === i && <CornerDownLeft className="ml-auto size-4 shrink-0 text-muted" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}
