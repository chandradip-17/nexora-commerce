"use client";

import { Plus, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { getProduct } from "@/lib/catalog";
import { formatPrice, plural } from "@/lib/format";
import { recommend } from "@/lib/recommend";
import { useStore } from "@/lib/store";
import { CartRow, CodeForm, ShippingProgress, TotalsList, useTotals } from "./cart-parts";
import { Thumb } from "./product-image";
import { Sheet } from "./sheet";
import { EmptyState, IconButton, LinkButton } from "./ui";

export function CartDrawer() {
  const open = useStore((s) => s.cartOpen);
  const set = useStore((s) => s.set);
  const close = () => set({ cartOpen: false });
  return (
    <Sheet open={open} onClose={close} label="Your bag" className="max-w-lg">
      <Contents close={close} />
    </Sheet>
  );
}

function Contents({ close }: { close: () => void }) {
  const { cart, code, totals } = useTotals();
  return (
    <>
      <div className="flex items-center justify-between px-5 pt-5 pb-4 md:px-7">
        <h2 className="text-title">Your bag{cart.length > 0 && <span className="ml-2 font-sans text-base font-normal tracking-normal text-muted">{plural(totals.itemCount, "item")}</span>}</h2>
        <IconButton label="Close bag" onClick={close}><X className="size-5" /></IconButton>
      </div>
      {cart.length === 0 ? (
        <div className="flex flex-1 items-center overflow-y-auto">
          <EmptyState icon={<ShoppingBag />} title="Nothing in here yet" text="Add something you like, or tell NEXORA AI what you need and let it do the looking.">
            <LinkButton href="/shop" onClick={close}>Explore the collection</LinkButton>
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-5 md:px-7">
            <ShippingProgress totals={totals} />
            <ul className="mt-3 border-t border-rule">{cart.map((l) => <CartRow key={`${l.productId}-${l.color}`} line={l} />)}</ul>
            <Suggestion />
          </div>
          <div className="space-y-4 border-t border-rule bg-surface px-5 pt-5 pb-6 md:px-7">
            <CodeForm />
            <TotalsList totals={totals} code={code} />
            <div className="grid grid-cols-[1fr_1.6fr] gap-2.5">
              <LinkButton href="/cart" variant="outline" size="lg" onClick={close}>View bag</LinkButton>
              <LinkButton href="/checkout" size="lg" onClick={close}>Check out</LinkButton>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function Suggestion() {
  const { cart, wishlist, viewed, preferences, addToCart } = useStore();
  const pick = useMemo(() => recommend({ preferences, viewed, wishlist, cart: cart.map((l) => l.productId) }, 1)[0], [cart, wishlist, viewed, preferences]);
  const product = pick && getProduct(pick.productId);
  if (!product) return null;
  return (
    <div className="flex items-center gap-4 py-5">
      <Thumb product={product} className="h-20 w-16" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-violet-deep">{pick.reason}</p>
        <Link href={`/product/${product.id}`} className="font-semibold underline-offset-4 hover:underline">{product.name}</Link>
        <p className="text-sm tabular-nums">{formatPrice(product.price)}</p>
      </div>
      <IconButton label={`Add ${product.name} to bag`} className="border border-rule-strong" onClick={() => addToCart(product.id)}><Plus className="size-5" /></IconButton>
    </div>
  );
}
