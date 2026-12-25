"use client";

import clsx from "clsx";
import { Heart, Scale } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MAX_PER_LINE } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { Swatches } from "./product-card";
import { Button, Stepper } from "./ui";

export function StockNote({ product }: { product: Product }) {
  if (product.stock === 0) return <p className="font-semibold text-danger">Out of stock</p>;
  if (product.stock < 10) return <p className="font-semibold text-danger">Only {product.stock} left</p>;
  return <p className="font-semibold text-success">In stock</p>;
}

/** Colour, quantity and every way to act on a product. */
export function Purchase({ product, color, onColor, buyNow }: { product: Product; color: string; onColor: (image: string) => void; buyNow?: boolean }) {
  const [quantity, setQuantity] = useState(1);
  const router = useRouter();
  const saved = useStore((s) => s.wishlist.includes(product.id));
  const comparing = useStore((s) => s.compare.includes(product.id));
  const { addToCart, toggleWishlist, toggleCompare } = useStore.getState();
  const out = product.stock === 0;
  const name = product.colors.find((c) => c.image === color)?.name;
  return (
    <div>
      <p><span className="text-muted">Colour </span><strong className="font-semibold">{name}</strong></p>
      <div className="mt-1.5"><Swatches product={product} value={color} onChange={onColor} size="lg" /></div>
      <div className="mt-5 flex items-center gap-4">
        <Stepper value={quantity} onChange={setQuantity} max={Math.max(1, Math.min(MAX_PER_LINE, product.stock))} label="Quantity" />
        <StockNote product={product} />
      </div>
      <div className={clsx("mt-5 grid gap-2.5", buyNow && "sm:grid-cols-2")}>
        <Button size="lg" disabled={out} onClick={() => addToCart(product.id, color, quantity)}>Add to bag</Button>
        {buyNow && <Button size="lg" variant="outline" disabled={out} onClick={() => { const { cart } = useStore.getState(); if (cart.some((l) => l.productId === product.id && l.color === color) || addToCart(product.id, color, quantity, { silent: true })) router.push("/checkout"); }}>Buy now</Button>}
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        <Button variant="quiet" className="-ml-3 px-3!" aria-pressed={saved} onClick={() => toggleWishlist(product.id)}><Heart className={clsx("size-4.5", saved && "fill-violet stroke-violet")} />{saved ? "Saved" : "Save"}</Button>
        <Button variant="quiet" className="px-3!" aria-pressed={comparing} onClick={() => toggleCompare(product.id)}><Scale className="size-4.5" />{comparing ? "In compare" : "Compare"}</Button>
      </div>
    </div>
  );
}
