"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeftRight, Check, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { BUNDLE_CODE, buildBundle, bundleThemes, getTheme, slotOptions, type BundleTheme } from "@/lib/bundles";
import { formatPrice, plural } from "@/lib/format";
import { calculateTotals } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { plateClass, ProductImage, Thumb } from "./product-image";
import { Button, PageHeader } from "./ui";

export function BundlesView() {
  const params = useSearchParams();
  const router = useRouter();
  const theme = getTheme(params.get("theme")) ?? bundleThemes[0];
  return (
    <>
      <PageHeader title="Smart bundles" text="Pick a moment and a budget. The set builds itself, and every piece can be swapped." />
      <div className="wrap pb-24">
        <div role="group" aria-label="Theme" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {bundleThemes.map((t) => (
            <button key={t.id} type="button" aria-pressed={t.id === theme.id} onClick={() => router.replace(`/bundles?theme=${t.id}`, { scroll: false })} className={clsx("min-h-12 shrink-0 rounded-full border px-5 font-semibold transition-colors focus-visible:rounded-full", t.id === theme.id ? "border-ink bg-ink text-paper" : "border-rule-strong hover:border-ink")}>{t.name}</button>
          ))}
        </div>
        <Builder key={theme.id} theme={theme} />
      </div>
    </>
  );
}

function Builder({ theme }: { theme: BundleTheme }) {
  const preferences = useStore((s) => s.preferences);
  const { addMany, set } = useStore.getState();
  const [budget, setBudget] = useState(theme.defaultBudget);
  /** Manual choices by slot label. null means the slot was removed. */
  const [picks, setPicks] = useState<Record<string, string | null>>({});
  const [swapping, setSwapping] = useState<string | null>(null);

  const auto = useMemo(() => buildBundle(theme, budget, preferences), [theme, budget, preferences]);
  const rows = theme.slots.map((slot) => {
    const options = slotOptions(slot);
    const chosen = picks[slot.label];
    const product = chosen === null ? undefined : chosen ? options.find((p) => p.id === chosen) : auto.items.find((i) => i.slot.label === slot.label)?.product;
    return { slot, options, product };
  });
  const seen = new Set<string>();
  const items = rows.filter((r): r is typeof r & { product: Product } => Boolean(r.product) && !seen.has(r.product!.id) && Boolean(seen.add(r.product!.id)));
  const totals = calculateTotals(items.map((i) => ({ productId: i.product.id, color: i.product.colors[0].image, quantity: 1 })), items.length >= 3 ? BUNDLE_CODE : null);
  const setPrice = totals.subtotal - totals.discount;
  const over = totals.subtotal - budget;
  const [lo, hi] = useMemo(() => {
    const prices = theme.slots.map((s) => s.options.length ? slotOptions(s).map((p) => p.price) : [0]);
    const min = prices.map((p) => Math.min(...p)).sort((a, b) => a - b).slice(0, 2).reduce((a, b) => a + b, 0);
    return [Math.ceil(min / 500) * 500, Math.ceil(prices.reduce((n, p) => n + Math.max(...p), 0) / 500) * 500];
  }, [theme]);

  return (
    <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
      <div className="lg:sticky lg:top-24">
        <div className="grid grid-cols-6 gap-2.5 md:gap-3">
          <AnimatePresence initial={false} mode="popLayout">
            {items.map(({ product }, i) => (
              <motion.div key={product.id} layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className={clsx("relative overflow-hidden rounded-card", plateClass[product.plate], tile(items.length, i))}>
                <Link href={`/product/${product.id}`} aria-label={product.name} className="absolute inset-0 focus-visible:-outline-offset-4 focus-visible:rounded-card"><ProductImage product={product} sizes="(min-width: 1024px) 30vw, 60vw" alt="" /></Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
      <div>
        <h2 className="text-section">{theme.name}</h2>
        <p className="mt-4 text-lg text-muted">{theme.line}.</p>
        <div className="mt-8">
          <label htmlFor="budget" className="flex items-baseline justify-between"><span className="font-semibold">Budget</span><output htmlFor="budget" className="text-title font-semibold tabular-nums">{formatPrice(budget)}</output></label>
          <input id="budget" type="range" min={lo} max={hi} step={500} value={Math.min(budget, hi)} onChange={(e) => { setBudget(Number(e.target.value)); setPicks({}); }} className="mt-3 h-8 w-full accent-violet" />
          <div className="flex justify-between text-sm text-muted tabular-nums"><span>{formatPrice(lo)}</span><span>{formatPrice(hi)}</span></div>
        </div>
        <ul className="mt-8 border-t border-rule">
          {rows.map(({ slot, options, product }) => (
            <li key={slot.label} className="border-b border-rule py-4">
              {product ? (
                <div className="flex items-center gap-4">
                  <Thumb product={product} className="h-20 w-16" />
                  <div className="min-w-0 flex-1"><p className="font-semibold">{product.name}</p><p className="text-sm text-muted">{slot.why}</p><p className="font-semibold tabular-nums">{formatPrice(product.price)}</p></div>
                  <div className="flex">
                    {options.length > 1 && <button type="button" aria-expanded={swapping === slot.label} aria-label={`Swap ${product.name}`} title="Swap" onClick={() => setSwapping(swapping === slot.label ? null : slot.label)} className={clsx("grid size-11 place-items-center rounded-full transition-colors hover:bg-ink/7 focus-visible:rounded-full", swapping === slot.label && "bg-ink/7")}><ArrowLeftRight className="size-4.5" /></button>}
                    <button type="button" aria-label={`Remove ${product.name}`} title="Remove" onClick={() => setPicks({ ...picks, [slot.label]: null })} className="grid size-11 place-items-center rounded-full transition-colors hover:bg-ink/7 focus-visible:rounded-full"><X className="size-4.5" /></button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div><p className="font-semibold">{slot.label}</p><p className="text-sm text-muted">{picks[slot.label] === null ? "You removed this one" : "Left out to stay in budget"}</p></div>
                  {options[0] && <Button size="sm" variant="outline" onClick={() => setPicks({ ...picks, [slot.label]: [...options].sort((a, b) => a.price - b.price)[0].id })}><Plus className="size-4" />Add from {formatPrice(Math.min(...options.map((o) => o.price)))}</Button>}
                </div>
              )}
              {swapping === slot.label && product && (
                <div role="group" aria-label={`Options for ${slot.label}`} className="no-scrollbar mt-4 flex gap-3 overflow-x-auto p-1">
                  {options.map((o) => (
                    <button key={o.id} type="button" aria-pressed={o.id === product.id} onClick={() => { setPicks({ ...picks, [slot.label]: o.id }); setSwapping(null); }} className="w-28 shrink-0 rounded-inner text-left focus-visible:rounded-inner">
                      <span className={clsx("relative block aspect-square overflow-hidden rounded-inner", plateClass[o.plate], o.id === product.id && "ring-2 ring-ink")}><ProductImage product={o} sizes="112px" alt="" />{o.id === product.id && <Check className="absolute top-2 right-2 size-5 rounded-full bg-ink p-1 text-paper" />}</span>
                      <span className="mt-1.5 block text-sm leading-tight font-medium">{o.name}</span>
                      <span className="block text-sm text-muted tabular-nums">{formatPrice(o.price)}</span>
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-6" aria-live="polite">
          <p className="flex flex-wrap items-baseline gap-x-3"><span className="font-display text-[2.5rem] leading-none font-semibold tracking-[-0.04em] tabular-nums">{formatPrice(setPrice)}</span>{totals.discount > 0 && <s className="text-muted tabular-nums">{formatPrice(totals.subtotal)}</s>}</p>
          <p className="mt-2 text-muted">{totals.discount > 0 ? `${formatPrice(totals.discount)} off with ${BUNDLE_CODE}, applied for you. ` : items.length < 3 ? "Three or more pieces take 12% off. " : ""}{over > 0 && <span className="text-danger">{formatPrice(over)} over your budget before the discount.</span>}</p>
        </div>
        <Button size="lg" className="mt-6 w-full" disabled={!items.length} onClick={() => { addMany(items.map((i) => ({ productId: i.product.id })), items.length >= 3 ? BUNDLE_CODE : undefined); set({ cartOpen: true }); }}>Add {plural(items.length, "piece")} to bag</Button>
      </div>
    </div>
  );
}

/** Mosaic spans for one to five pieces. */
function tile(count: number, i: number) {
  if (count === 1) return "col-span-6 aspect-square";
  if (count === 2) return "col-span-3 aspect-3/4";
  if (count === 3) return i === 0 ? "col-span-6 aspect-2/1" : "col-span-3 aspect-square";
  if (count === 4) return "col-span-3 aspect-square";
  return i < 2 ? "col-span-3 aspect-square" : "col-span-2 aspect-4/5";
}
