"use client";

import clsx from "clsx";
import Image from "next/image";
import { useState } from "react";
import { colorSrc, cutoutSrc } from "@/lib/catalog";
import type { Product } from "@/lib/types";
import { Symbol } from "./brand";

export const plateClass: Record<Product["plate"], string> = {
  ivory: "bg-plate-ivory", lavender: "bg-plate-lavender", mist: "bg-plate-mist", sand: "bg-plate-sand", blush: "bg-plate-blush", sage: "bg-plate-sage",
};

/** next/image with a branded fallback, so a missing file never shows a broken icon. */
export function SafeImage({ src, alt, sizes, className, priority, fit = "cover" }: { src: string; alt: string; sizes: string; className?: string; priority?: boolean; fit?: "cover" | "contain" }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (failed === src) {
    return (
      <span role="img" aria-label={alt || "Image unavailable"} className="absolute inset-0 grid place-items-center">
        <Symbol className="size-10 opacity-25" />
      </span>
    );
  }
  return <Image src={src} alt={alt} fill sizes={sizes} preload={priority} onError={() => setFailed(src)} className={clsx(fit === "cover" ? "object-cover" : "object-contain", className)} />;
}

/** Product on its plate in the chosen colour. Fills its positioned parent. */
export function ProductImage({ product, color, sizes, priority, className, alt }: { product: Product; color?: string; sizes: string; priority?: boolean; className?: string; alt?: string }) {
  const chosen = product.colors.find((c) => c.image === color) ?? product.colors[0];
  return (
    <SafeImage
      src={colorSrc(product, chosen.image)}
      alt={alt ?? `${product.name} in ${chosen.name}`}
      sizes={sizes}
      priority={priority}
      fit={product.imageKind === "photo" ? "cover" : "contain"}
      className={className}
    />
  );
}

export function Thumb({ product, color, className, size = "80px" }: { product: Product; color?: string; className?: string; size?: string }) {
  return (
    <span className={clsx("relative block shrink-0 overflow-hidden rounded-inner", plateClass[product.plate], className)}>
      <ProductImage product={product} color={color} sizes={size} alt="" />
    </span>
  );
}

/** Transparent product for compositions. Falls back to the plate version. */
export function Cutout({ product, color, sizes, className, priority }: { product: Product; color?: string; sizes: string; className?: string; priority?: boolean }) {
  const src = cutoutSrc(product, color);
  if (!src) {
    return (
      <span className={clsx("absolute inset-[9%] overflow-hidden rounded-card", className)}>
        <SafeImage src={colorSrc(product)} alt={product.name} sizes={sizes} priority={priority} />
      </span>
    );
  }
  return <SafeImage src={src} alt={product.name} sizes={sizes} fit="contain" className={className} priority={priority} />;
}
