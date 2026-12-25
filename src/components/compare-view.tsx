"use client";

import clsx from "clsx";
import { Plus, Scale, X } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { comparisonSummary } from "@/lib/assistant/local";
import { getProducts, products } from "@/lib/catalog";
import { formatCount, formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { Spark } from "./brand";
import { plateClass, ProductImage } from "./product-image";
import { Button, EmptyState, IconButton, LinkButton, PageHeader, Price, Skeleton } from "./ui";

const EXAMPLE = ["halo-over-ear", "monolith-studio", "tempo-wired"];

export function CompareView() {
  const { compare: ids, hydrated, toggleCompare, setCompare, addToCart, openAssistant } = useStore();
  const items = useMemo(() => getProducts(ids), [ids]);
  const rows = useMemo(() => {
    const keys = [...new Set(items.flatMap((p) => Object.keys(p.specs)))];
    const shared = (k: string) => items.filter((p) => p.specs[k]).length;
    return keys.sort((a, b) => shared(b) - shared(a)).filter((k) => shared(k) > 1 || items.length < 2 || keys.length <= 6);
  }, [items]);

  if (!hydrated) return <div className="wrap py-16"><Skeleton className="h-16 w-64" /><Skeleton className="mt-10 h-96" /></div>;
  if (!items.length)
    return (
      <EmptyState icon={<Scale />} title="Put two or three things side by side" text="Add products with the scales button on any card, or see how it works with three pairs of headphones.">
        <Button onClick={() => setCompare(EXAMPLE)}>Compare three headphones</Button>
        <LinkButton href="/shop" variant="outline">Choose products</LinkButton>
      </EmptyState>
    );

  const lowest = Math.min(...items.map((p) => p.price));
  const highest = Math.max(...items.map((p) => p.rating));
  const mixed = new Set(items.map((p) => p.type)).size > 1;
  const suggestion = products.find((p) => p.category === items[0].category && !ids.includes(p.id) && (p.type === items[0].type || p.tags.some((t) => items[0].tags.includes(t))) && p.stock > 0);
  const slots = items.length + (items.length < 3 ? 1 : 0);
  const cols = slots === 2 ? "min-w-[30rem] grid-cols-[6rem_repeat(2,minmax(0,1fr))] md:grid-cols-[9rem_repeat(2,minmax(0,1fr))]" : "min-w-[42rem] grid-cols-[6rem_repeat(3,minmax(0,1fr))] md:grid-cols-[9rem_repeat(3,minmax(0,1fr))]";
  const cell = "border-t border-rule px-4 py-4 md:px-6";
  const head = "sticky left-0 z-10 border-t border-rule bg-paper py-4 pr-3 text-left font-normal text-muted";

  const row = (label: string, render: (p: Product) => React.ReactNode, best?: (p: Product) => boolean) => (
    <div role="row" className="contents" key={label}>
      <div role="rowheader" className={head}>{label}</div>
      {items.map((p) => <div role="cell" key={p.id} className={clsx(cell, items.length > 1 && best?.(p) && "bg-lavender/60 font-semibold")}>{render(p)}</div>)}
      {items.length < 3 && <div role="cell" className={cell} />}
    </div>
  );

  return (
    <>
      <PageHeader title="Compare"><Button variant="outline" onClick={() => setCompare([])}>Clear all</Button></PageHeader>
      <div className="wrap pb-24">
        {items.length > 1 && (
          <div className="mb-12 grid gap-5 rounded-card bg-lavender p-6 md:grid-cols-[1fr_auto] md:items-end md:p-10">
            <div><h2 className="flex items-center gap-2.5 text-title"><Spark className="size-5 text-violet" />What actually differs</h2><p className="mt-4 max-w-3xl text-lg">{comparisonSummary(items)}{mixed && " These are different kinds of product, so weigh them on what you need first."}</p></div>
            <Button variant="ai" onClick={() => openAssistant(`Compare ${items.map((p) => p.name).join(" and ")}`)}>Discuss it</Button>
          </div>
        )}
        <div className="relative -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <div role="table" aria-label="Product comparison" className={clsx("grid", cols)}>
            <div role="row" className="contents">
              <div role="columnheader" className="sticky left-0 z-10 bg-paper"><span className="sr-only">Attribute</span></div>
              {items.map((p) => (
                <div role="columnheader" key={p.id} className="relative px-2 pb-6 md:px-3">
                  <Link href={`/product/${p.id}`} className={clsx("relative block aspect-square overflow-hidden rounded-card", plateClass[p.plate])}><ProductImage product={p} sizes="30vw" /></Link>
                  <IconButton label={`Remove ${p.name}`} onClick={() => toggleCompare(p.id)} className="absolute! top-2 right-4 bg-surface/92 hover:bg-ink hover:text-paper"><X className="size-4" /></IconButton>
                  <h2 className="mt-4 px-2 text-title md:px-3">{p.name}</h2>
                </div>
              ))}
              {items.length < 3 && (
                <div role="columnheader" className="px-2 pb-6 md:px-3">
                  <div className="flex aspect-square flex-col items-center justify-center gap-4 rounded-card border border-dashed border-rule-strong p-4 text-center">
                    {suggestion ? (
                      <><p className="text-muted">Room for one more</p><Button variant="outline" size="sm" className="h-auto! py-2 whitespace-normal!" onClick={() => toggleCompare(suggestion.id)}><Plus className="size-4 shrink-0" />{suggestion.name}</Button></>
                    ) : null}
                    <Link href="/shop" className="font-semibold underline underline-offset-4">Choose another</Link>
                  </div>
                </div>
              )}
            </div>
            {row("Price", (p) => <Price value={p.price} original={p.originalPrice} />, (p) => p.price === lowest)}
            {row("Rating", (p) => <span className="tabular-nums">{p.rating} from {formatCount(p.reviewCount)}</span>, (p) => p.rating === highest)}
            {row("Best at", (p) => p.features[0])}
            {rows.map((k) => row(k, (p) => p.specs[k] ?? <span className="text-muted">Not listed</span>))}
            {row("Colours", (p) => p.colors.map((c) => c.name).join(", "))}
            {row("Stock", (p) => (p.stock === 0 ? "Out of stock" : p.stock < 10 ? `Only ${p.stock} left` : "In stock"))}
            <div role="row" className="contents">
              <div role="rowheader" className={head}><span className="sr-only">Buy</span></div>
              {items.map((p) => <div role="cell" key={p.id} className={cell}><Button disabled={!p.stock} className="w-full" onClick={() => addToCart(p.id)} aria-label={`Add ${p.name} to bag for ${formatPrice(p.price)}`}>Add to bag</Button></div>)}
              {items.length < 3 && <div role="cell" className={cell} />}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
