"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { getProduct } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { Gallery } from "./gallery";
import { Purchase } from "./purchase";
import { Sheet } from "./sheet";
import { IconButton, LinkButton, Price, Rating } from "./ui";

export function QuickView() {
  const id = useStore((s) => s.quickView);
  const set = useStore((s) => s.set);
  const product = id ? getProduct(id) : undefined;
  const close = () => set({ quickView: null });
  return (
    <Sheet open={Boolean(product)} onClose={close} label={product ? `Quick view: ${product.name}` : "Quick view"} side="center" className="max-w-5xl">
      {product && <Body key={product.id} product={product} close={close} />}
    </Sheet>
  );
}

function Body({ product, close }: { product: Product; close: () => void }) {
  const [color, setColor] = useState(product.colors[0].image);
  return (
    <div className="grid gap-6 p-4 md:grid-cols-2 md:gap-10 md:p-6">
      <Gallery product={product} color={color} compact />
      <div className="flex flex-col md:py-4 md:pr-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-title">{product.name}</h2>
          <IconButton label="Close quick view" onClick={close} className="-mt-1.5"><X className="size-5" /></IconButton>
        </div>
        <Rating value={product.rating} count={product.reviewCount} className="mt-2" />
        <p className="mt-4 text-muted">{product.description}</p>
        <Price value={product.price} original={product.originalPrice} className="mt-5 mb-6 text-2xl" />
        <Purchase product={product} color={color} onColor={setColor} />
        <LinkButton href={`/product/${product.id}?color=${color}`} variant="outline" className="mt-3 self-start" onClick={close}>Full details</LinkButton>
      </div>
    </div>
  );
}
