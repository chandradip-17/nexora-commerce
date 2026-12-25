"use client";

import { ShoppingBag } from "lucide-react";
import { useMemo } from "react";
import { getProduct } from "@/lib/catalog";
import { plural } from "@/lib/format";
import { recommend } from "@/lib/recommend";
import { useStore } from "@/lib/store";
import { CartRow, CodeForm, ShippingProgress, TotalsList, useTotals } from "./cart-parts";
import { ProductCard, ProductGrid } from "./product-card";
import { EmptyState, LinkButton, PageHeader, Skeleton } from "./ui";

export function CartView() {
  const { cart, code, totals } = useTotals();
  const { hydrated, wishlist, viewed, preferences } = useStore();
  const picks = useMemo(() => recommend({ preferences, viewed, wishlist, cart: cart.map((l) => l.productId) }, 4), [cart, wishlist, viewed, preferences]);
  if (!hydrated) return <div className="wrap py-16"><Skeleton className="h-16 w-64" /><Skeleton className="mt-10 h-80" /></div>;
  if (!cart.length)
    return <EmptyState icon={<ShoppingBag />} title="Nothing in here yet" text="Add something you like, or start from a ready-made set."><LinkButton href="/shop">Explore the collection</LinkButton><LinkButton href="/bundles" variant="outline">Browse bundles</LinkButton></EmptyState>;
  return (
    <>
      <PageHeader title="Your bag" text={plural(totals.itemCount, "item")} />
      <div className="wrap grid items-start gap-12 pb-24 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-20">
        <ul className="border-t border-rule">{cart.map((l) => <CartRow key={`${l.productId}-${l.color}`} line={l} large />)}</ul>
        <aside aria-label="Order summary" className="space-y-6 rounded-card bg-surface p-6 md:p-8 lg:sticky lg:top-24">
          <ShippingProgress totals={totals} />
          <CodeForm />
          <TotalsList totals={totals} code={code} />
          <LinkButton href="/checkout" size="lg" className="w-full">Check out</LinkButton>
        </aside>
      </div>
      <section className="wrap pb-24" aria-labelledby="more"><h2 id="more" className="mb-10 text-section">Finish the thought</h2><ProductGrid>{picks.map((r) => <ProductCard key={r.productId} product={getProduct(r.productId)!} reason={r.reason} />)}</ProductGrid></section>
    </>
  );
}
