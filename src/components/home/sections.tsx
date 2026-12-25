"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BUNDLE_CODE, buildBundle, getTheme } from "@/lib/bundles";
import { categories, getProduct, products } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { calculateTotals } from "@/lib/pricing";
import { recommend } from "@/lib/recommend";
import { bestColor, parseQuery, searchCatalog } from "@/lib/search";
import { useStore } from "@/lib/store";
import type { Aesthetic } from "@/lib/types";
import { inspirationSamples } from "@/lib/visual";
import { Spark } from "../brand";
import { ProductCard, ProductGrid } from "../product-card";
import { Cutout, SafeImage, Thumb } from "../product-image";
import { describeQuery } from "../search-overlay";
import { Button, Chip, LinkButton } from "../ui";

export function CategoryIndex() {
  const [active, setActive] = useState(0);
  return (
    <section aria-labelledby="categories" className="wrap section-gap">
      <h2 id="categories" className="sr-only">Shop by category</h2>
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <div className="relative hidden aspect-4/5 overflow-hidden rounded-card bg-plate-ivory lg:block" aria-hidden="true">
          <AnimatePresence initial={false}>
            <motion.div key={active} className="absolute inset-0" initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
              <SafeImage src={categories[active].image} alt="" sizes="40vw" />
            </motion.div>
          </AnimatePresence>
        </div>
        <ul className="border-t border-rule" onMouseLeave={() => setActive(0)}>
          {categories.map((c, i) => (
            <li key={c.slug} className="border-b border-rule">
              <Link href={`/category/${c.slug}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} className="group flex items-center gap-5 py-4 lg:block lg:py-6">
                <span className="relative size-20 shrink-0 overflow-hidden rounded-inner bg-plate-ivory lg:hidden"><SafeImage src={c.image} alt="" sizes="80px" /></span>
                <span className="block transition-transform duration-500 ease-out lg:group-hover:translate-x-4 lg:group-focus-visible:translate-x-4">
                  <span className={clsx("block font-display text-title leading-none font-semibold tracking-[-0.035em] transition-colors duration-300 lg:text-section", active !== i && "lg:text-ink/58")}>{c.name}</span>
                  <span className={clsx("mt-2 block text-muted transition-opacity duration-300", active !== i && "lg:opacity-0")}>{c.line}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const trending = (() => {
  const seen = new Set<string>();
  return [...products].filter((p) => p.stock > 0).sort((a, b) => b.reviewCount * b.rating - a.reviewCount * a.rating).filter((p) => !seen.has(p.type) && seen.add(p.type)).slice(0, 8);
})();

export function Trending() {
  return (
    <section aria-labelledby="trending" className="wrap pb-[clamp(4.5rem,9vw,9rem)]">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-5 md:mb-14">
        <h2 id="trending" className="text-section">Trending now</h2>
        <LinkButton href="/shop?sort=rating" variant="outline">Shop everything</LinkButton>
      </div>
      <ProductGrid>{trending.map((p) => <ProductCard key={p.id} product={p} />)}</ProductGrid>
    </section>
  );
}

const lines = ["Black headphones under ₹8,000", "A warm gift for under ₹3,000", "Leather jacket, something bold", "Minimal lamp for my desk"];

export function SayIt() {
  const [value, setValue] = useState(lines[0]);
  const openAssistant = useStore((s) => s.openAssistant);
  const parsed = useMemo(() => parseQuery(value), [value]);
  const hits = useMemo(() => (value.trim() ? searchCatalog(parsed).slice(0, 3) : []), [parsed, value]);
  const understood = describeQuery(parsed);
  return (
    <section aria-labelledby="say-it" className="bg-ink text-paper">
      <div className="wrap section-gap grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
        <div>
          <h2 id="say-it" className="text-section">Say it like you’d say it out loud</h2>
          <form className="mt-10 md:mt-14" onSubmit={(e) => { e.preventDefault(); if (value.trim()) openAssistant(value); }}>
            <label htmlFor="say" className="text-muted-dark">What are you after?</label>
            <input id="say" value={value} maxLength={200} onChange={(e) => setValue(e.target.value)} autoComplete="off" className="mt-2 w-full border-b-2 border-paper/30 bg-transparent pb-4 font-display text-title font-medium outline-none placeholder:text-muted-dark focus:border-violet focus-visible:outline-none md:text-[2.25rem]" placeholder="A lamp, a gift, a weekend" />
            <p className="mt-5 flex min-h-9 flex-wrap items-center gap-2" aria-live="polite">
              {understood.length > 0 ? understood.map((u) => <motion.span key={u} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-full bg-violet px-3.5 py-1.5 text-[0.95rem] font-semibold text-surface">{u}</motion.span>) : <span className="text-muted-dark">Mention a colour, a price or a feeling.</span>}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              <Button type="submit" variant="paper" size="lg" disabled={!value.trim()}><Spark className="text-violet" />Ask NEXORA AI</Button>
              {lines.filter((l) => l !== value).slice(0, 2).map((l) => <Button key={l} variant="ghostDark" size="lg" className="whitespace-normal! max-sm:w-full" onClick={() => setValue(l)}>{l}</Button>)}
            </div>
          </form>
        </div>
        <div className="lg:self-end">
          <ul className="border-t border-rule-dark">
            <AnimatePresence initial={false} mode="popLayout">
              {hits.map(({ product: p }) => {
                const color = bestColor(p, parsed.colors).image;
                return (
                  <motion.li key={p.id} layout="position" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="border-b border-rule-dark">
                    <Link href={`/product/${p.id}?color=${color}`} className="group flex items-center gap-5 py-4">
                      <Thumb product={p} color={color} className="h-28 w-24" size="100px" />
                      <span className="min-w-0 flex-1"><span className="block text-lg font-semibold underline-offset-4 group-hover:underline">{p.name}</span><span className="block text-muted-dark">{p.tagline}</span></span>
                      <span className="font-semibold tabular-nums">{formatPrice(p.price)}</span>
                    </Link>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          {!hits.length && <p className="py-10 text-muted-dark">{value.trim() ? "Nothing matches that yet. The assistant can suggest the nearest thing." : "Results appear here as you type."}</p>}
        </div>
      </div>
    </section>
  );
}

export const aestheticLabels: Record<Aesthetic, string> = { minimal: "Minimal", warm: "Warm", bold: "Bold", classic: "Classic", technical: "Technical", natural: "Natural" };

export function Curated() {
  const { preferences, viewed, wishlist, cart, setPreferences } = useStore();
  const picks = useMemo(() => recommend({ preferences, viewed, wishlist, cart: cart.map((l) => l.productId) }, 4), [preferences, viewed, wishlist, cart]);
  const toggle = (a: Aesthetic) => setPreferences({ ...preferences, aesthetics: preferences.aesthetics.includes(a) ? preferences.aesthetics.filter((x) => x !== a) : [...preferences.aesthetics, a] });
  return (
    <section aria-labelledby="curated" className="wrap section-gap">
      <div className="mb-10 grid items-end gap-6 md:mb-14 lg:grid-cols-2">
        <h2 id="curated" className="text-section">Curated for you</h2>
        <div className="lg:justify-self-end">
          <p className="mb-3 text-muted">Pick what feels like you. The shelf reorders as you go.</p>
          <div role="group" aria-label="Your aesthetics" className="flex flex-wrap gap-2">
            {(Object.keys(aestheticLabels) as Aesthetic[]).map((a) => <Chip key={a} active={preferences.aesthetics.includes(a)} onClick={() => toggle(a)}>{aestheticLabels[a]}</Chip>)}
          </div>
        </div>
      </div>
      <ProductGrid>
        {picks.map((r) => (
          <motion.div key={r.productId} layout="position" initial={false} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
            <ProductCard product={getProduct(r.productId)!} reason={r.reason} />
          </motion.div>
        ))}
      </ProductGrid>
    </section>
  );
}

const desk = buildBundle(getTheme("quiet-desk")!);
const deskTotals = calculateTotals(desk.items.map((i) => ({ productId: i.product.id, color: i.product.colors[0].image, quantity: 1 })), BUNDLE_CODE);
const deskSpots = [
  { x: 56, y: 76, size: 58 }, { x: 24, y: 36, size: 52 }, { x: 86, y: 60, size: 25 }, { x: 65, y: 34, size: 46 }, { x: 14, y: 80, size: 26 },
];

export function BundleFeature() {
  const addMany = useStore((s) => s.addMany);
  return (
    <section aria-labelledby="bundle" className="wrap pb-[clamp(4.5rem,9vw,9rem)]">
      <div className="grid overflow-hidden rounded-card bg-plate-sand lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="relative aspect-square self-end lg:aspect-auto lg:h-full lg:min-h-160">
          {desk.items.map(({ product }, i) => {
            const spot = deskSpots[i] ?? deskSpots[0];
            return <div key={product.id} className="absolute aspect-square -translate-1/2" style={{ left: `${spot.x}%`, top: `${spot.y}%`, width: `${spot.size}%` }}><Cutout product={product} sizes="(min-width: 1024px) 28vw, 55vw" /></div>;
          })}
        </div>
        <div className="flex flex-col p-6 pt-2 md:p-12 lg:py-16">
          <h2 id="bundle" className="text-section">The quiet desk</h2>
          <p className="mt-4 text-lg text-muted">Pieces chosen to work together, built to a budget you set.</p>
          <ul className="mt-8 border-t border-ink/12">
            {desk.items.map(({ product, slot }) => (
              <li key={product.id} className="flex items-baseline justify-between gap-4 border-b border-ink/12 py-3">
                <Link href={`/product/${product.id}`} className="min-w-0"><span className="font-semibold underline-offset-4 hover:underline">{product.name}</span><span className="block text-sm text-muted">{slot.why}</span></Link>
                <span className="tabular-nums">{formatPrice(product.price)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 flex flex-wrap items-baseline gap-x-3 text-2xl font-semibold tabular-nums">
            {formatPrice(deskTotals.total)}
            <span className="text-base font-normal text-muted">{formatPrice(deskTotals.discount)} off as a set</span>
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button size="lg" onClick={() => addMany(desk.items.map((i) => ({ productId: i.product.id })), BUNDLE_CODE)}>Add the set</Button>
            <LinkButton href="/bundles?theme=quiet-desk" size="lg" variant="outline">Make it yours</LinkButton>
          </div>
        </div>
      </div>
    </section>
  );
}

export function VisualStrip() {
  return (
    <section aria-labelledby="visual" className="pb-[clamp(4.5rem,9vw,9rem)]">
      <div className="wrap mb-10 flex flex-wrap items-end justify-between gap-5 md:mb-14">
        <div>
          <h2 id="visual" className="text-section">Start from a picture</h2>
          <p className="mt-4 max-w-lg text-lg text-muted">Choose a scene you like, or upload your own, and see what in the store belongs in it.</p>
        </div>
        <LinkButton href="/visual-search" variant="outline">Upload a picture</LinkButton>
      </div>
      <ul className="wrap no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto py-1 lg:grid lg:grid-cols-6">
        {inspirationSamples.map((s) => (
          <li key={s.id} className="w-[58vw] shrink-0 snap-start sm:w-[34vw] lg:w-auto">
            <Link href={`/visual-search?sample=${s.id}`} className="group block rounded-card">
              <span className="relative block aspect-3/4 overflow-hidden rounded-card bg-plate-ivory"><SafeImage src={s.image} alt={s.alt} sizes="(min-width: 1024px) 15vw, 58vw" className="transition-transform duration-700 ease-out group-hover:scale-105" /></span>
              <span className="mt-3 block font-semibold underline-offset-4 group-hover:underline">{s.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
