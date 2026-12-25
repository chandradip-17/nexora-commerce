"use client";

import { ChevronDown, RotateCcw, Truck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { categoryName, getProduct } from "@/lib/catalog";
import { formatCount, formatDate, formatPrice } from "@/lib/format";
import { policies } from "@/lib/policies";
import { estimateDelivery, FREE_SHIPPING_THRESHOLD } from "@/lib/pricing";
import { relatedTo } from "@/lib/recommend";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { Spark } from "./brand";
import { Gallery } from "./gallery";
import { ProductCard, ProductGrid } from "./product-card";
import { Purchase } from "./purchase";
import { Button, Price, Rating } from "./ui";

export function ProductView({ product }: { product: Product }) {
  const wanted = useSearchParams().get("color");
  const initial = product.colors.find((c) => c.image === wanted)?.image ?? product.colors[0].image;
  const [color, setColor] = useState(initial);
  const [arrives, setArrives] = useState<string | null>(null);
  const view = useStore((s) => s.view);
  const hydrated = useStore((s) => s.hydrated);
  const openAssistant = useStore((s) => s.openAssistant);
  const related = useMemo(() => relatedTo(product, 4), [product]);

  // The date depends on the visitor's clock, so it is filled in after load.
  useEffect(() => { queueMicrotask(() => setArrives(formatDate(estimateDelivery(new Date(), "standard")))); }, []);
  useEffect(() => { if (hydrated) view(product.id); }, [hydrated, product.id, view]);

  const pick = (image: string) => {
    setColor(image);
    window.history.replaceState(null, "", image === product.colors[0].image ? window.location.pathname : `?color=${image}`);
  };

  return (
    <>
      <div className="wrap pt-5">
        <nav aria-label="Breadcrumb" className="mb-5 text-[0.95rem] text-muted">
          <ol className="flex flex-wrap gap-x-2">
            <li><Link href="/shop" className="underline-offset-4 hover:text-ink hover:underline">Shop</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href={`/category/${product.category}`} className="underline-offset-4 hover:text-ink hover:underline">{categoryName(product.category)}</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink">{product.name}</li>
          </ol>
        </nav>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-16">
          <Gallery product={product} color={color} />
          <div className="lg:sticky lg:top-24">
            <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] leading-[0.98] tracking-[-0.04em]">{product.name}</h1>
            <p className="mt-3 text-lg text-muted">{product.tagline}</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <Price value={product.price} original={product.originalPrice} className="text-2xl" />
              <a href="#reviews" className="rounded-lg underline-offset-4 hover:underline"><Rating value={product.rating} count={product.reviewCount} className="text-base" /></a>
            </div>
            <div className="mt-6 border-t border-rule pt-6"><Purchase product={product} color={color} onColor={pick} buyNow /></div>
            <ul className="mt-5 space-y-3 border-t border-rule pt-5">
              <li className="flex gap-3"><Truck className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><span>{arrives ? <>Arrives by <strong>{arrives}</strong></> : "Arrives in about five working days"}<span className="block text-sm text-muted">Free over {formatPrice(FREE_SHIPPING_THRESHOLD)}. Express available at checkout.</span></span></li>
              <li className="flex gap-3"><RotateCcw className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><span>14 days to change your mind<span className="block text-sm text-muted">Unused and in its packaging.</span></span></li>
            </ul>
            <Button variant="ai" className="mt-6 w-full bg-lavender! text-violet-deep! hover:bg-lavender-2!" onClick={() => openAssistant(`Tell me about ${product.name}`)}><Spark />Ask NEXORA AI about this</Button>
          </div>
        </div>
      </div>

      <section className="wrap section-gap grid gap-12 lg:grid-cols-2 lg:gap-20" aria-label="Product information">
        <div>
          <h2 className="text-section">{product.tagline}</h2>
          <p className="mt-6 max-w-xl text-xl leading-relaxed">{product.description}</p>
          <ul className="mt-8 max-w-xl border-t border-rule">{product.features.map((f) => <li key={f} className="border-b border-rule py-3.5">{f}</li>)}</ul>
        </div>
        <div>
          <Panel title="Specifications" open>
            <dl>{Object.entries(product.specs).map(([k, v]) => <div key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-2"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}</dl>
          </Panel>
          <Panel title="Delivery and returns"><p>{policies.shipping.text}</p><p className="mt-3">{policies.returns.text}</p></Panel>
          <Panel title="Payment"><p>{policies.payment.text}</p></Panel>
        </div>
      </section>

      <section id="reviews" className="border-y border-rule bg-surface" aria-labelledby="reviews-title">
        <div className="wrap section-gap grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20">
          <div>
            <h2 id="reviews-title" className="sr-only">Reviews</h2>
            <p className="font-display text-[clamp(5rem,11vw,9rem)] leading-[0.8] font-semibold tracking-[-0.06em] tabular-nums">{product.rating}</p>
            <p className="mt-6">out of 5, from {formatCount(product.reviewCount)} ratings</p>
            <p className="mt-2 text-sm text-muted">Sample data for this demo store.</p>
          </div>
          <ul>
            {product.reviews.map((r) => (
              <li key={r.title} className="border-t border-rule py-8 first:border-t-0 first:pt-0">
                <Rating value={r.rating} />
                <h3 className="mt-2 text-title">{r.title}</h3>
                <p className="mt-3 max-w-2xl text-lg">{r.body}</p>
                <p className="mt-4 text-muted">{r.author}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap section-gap" aria-labelledby="related">
        <h2 id="related" className="mb-10 text-section md:mb-14">Goes well with this</h2>
        <ProductGrid>{related.map((r) => <ProductCard key={r.productId} product={getProduct(r.productId)!} reason={r.reason} />)}</ProductGrid>
      </section>
    </>
  );
}

function Panel({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group border-b border-rule first:border-t">
      <summary className="flex min-h-16 items-center justify-between text-lg font-semibold">{title}<ChevronDown className="size-5 transition-transform duration-300 group-open:rotate-180" aria-hidden="true" /></summary>
      <div className="pb-6">{children}</div>
    </details>
  );
}
