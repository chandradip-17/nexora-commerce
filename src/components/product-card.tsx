"use client";

import clsx from "clsx";
import { Eye, Heart, Plus, Scale } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { gallerySrc } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { Spark } from "./brand";
import { plateClass, ProductImage, SafeImage } from "./product-image";
import { Price, Rating } from "./ui";

export function Swatches({ product, value, onChange, size = "sm" }: { product: Product; value: string; onChange: (image: string) => void; size?: "sm" | "lg" }) {
  return (
    <div role="group" aria-label="Colour" className={clsx("flex", size === "sm" ? "-ml-1.5" : "-ml-1 gap-1")}>
      {product.colors.map((c) => (
        <button
          key={c.image}
          type="button"
          aria-label={c.name}
          aria-pressed={value === c.image}
          title={c.name}
          onClick={() => onChange(c.image)}
          className={clsx("grid place-items-center rounded-full focus-visible:rounded-full", size === "sm" ? "size-7" : "size-11")}
        >
          <span
            className={clsx("rounded-full border border-ink/15 ring-offset-2 ring-offset-paper transition-shadow duration-200", size === "sm" ? "size-3.5" : "size-7", value === c.image && "ring-[1.5px] ring-ink")}
            style={{ backgroundColor: c.hex }}
          />
        </button>
      ))}
    </div>
  );
}

const action = "grid size-10 place-items-center rounded-full bg-surface/92 text-ink shadow-sm backdrop-blur-sm transition-[opacity,transform,background-color,color] duration-200 hover:bg-ink hover:text-paper focus-visible:rounded-full";

export function ProductCard({ product, reason, color, sizes = "(min-width: 1024px) 22vw, 46vw", priority }: { product: Product; reason?: string; color?: string; sizes?: string; priority?: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const active = picked ?? color ?? product.colors[0].image;
  const saved = useStore((s) => s.wishlist.includes(product.id));
  const comparing = useStore((s) => s.compare.includes(product.id));
  const { toggleWishlist, toggleCompare, addToCart, set } = useStore.getState();
  const href = `/product/${product.id}${active === product.colors[0].image ? "" : `?color=${active}`}`;
  // The close-up belongs to the first colour, so other colours lift instead of swapping.
  const swaps = active === product.colors[0].image;

  return (
    <article className="group/card relative flex min-w-0 flex-col">
      <div className={clsx("relative aspect-4/5 overflow-hidden rounded-card", plateClass[product.plate])}>
        <Link href={href} className="absolute inset-0 focus-visible:-outline-offset-4 focus-visible:rounded-card" aria-label={product.name}>
          <span className={clsx("absolute inset-0 transition-transform duration-700 ease-out", !swaps && "group-hover/card:scale-[1.045]")}>
            <ProductImage product={product} color={active} sizes={sizes} priority={priority} alt="" />
          </span>
          {swaps && (
            <span className="absolute inset-0 opacity-0 transition-opacity duration-500 ease-out [@media(hover:hover)]:group-hover/card:opacity-100">
              <SafeImage src={gallerySrc(product, "detail")} alt="" sizes={sizes} />
            </span>
          )}
        </Link>
        {product.stock === 0 ? <Tag>Out of stock</Tag> : product.stock < 10 ? <Tag>Only {product.stock} left</Tag> : product.isNew ? <Tag>New</Tag> : null}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button type="button" aria-pressed={saved} aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`} onClick={() => toggleWishlist(product.id)} className={action}>
            <Heart className={clsx("size-[1.1rem]", saved && "fill-violet stroke-violet")} />
          </button>
          <button
            type="button"
            aria-pressed={comparing}
            aria-label={comparing ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
            onClick={() => toggleCompare(product.id)}
            className={clsx(action, comparing ? "bg-ink! text-paper!" : "max-md:hidden md:translate-y-[-4px] md:opacity-0 md:group-focus-within/card:translate-y-0 md:group-focus-within/card:opacity-100 md:group-hover/card:translate-y-0 md:group-hover/card:opacity-100")}
          >
            <Scale className="size-[1.1rem]" />
          </button>
        </div>
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
          <button type="button" onClick={() => set({ quickView: product.id })} aria-label={`Quick view of ${product.name}`} className={clsx(action, "max-md:hidden md:translate-y-1 md:opacity-0 md:group-focus-within/card:translate-y-0 md:group-focus-within/card:opacity-100 md:group-hover/card:translate-y-0 md:group-hover/card:opacity-100")}>
            <Eye className="size-[1.1rem]" />
          </button>
          <button type="button" disabled={product.stock === 0} onClick={() => addToCart(product.id, active)} aria-label={`Add ${product.name} to bag`} className={clsx(action, "ml-auto disabled:hidden")}>
            <Plus className="size-5" />
          </button>
        </div>
      </div>
      {reason && (
        <p className="mt-3 flex items-start gap-1.5 text-sm leading-snug font-medium text-violet-deep">
          <Spark className="mt-[0.2rem] size-3.5" />
          {reason}
        </p>
      )}
      <div className={clsx("flex items-start justify-between gap-3", reason ? "mt-1.5" : "mt-3.5")}>
        <h3 className="font-sans text-[1.02rem] leading-snug font-semibold">
          <Link href={href} className="underline-offset-4 hover:underline">{product.name}</Link>
        </h3>
        <Rating value={product.rating} count={product.reviewCount} className="mt-0.5 shrink-0 max-sm:[&>span:last-child]:hidden" />
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
        <Price value={product.price} original={product.originalPrice} />
        {product.colors.length > 1 && <Swatches product={product} value={active} onChange={setPicked} />}
      </div>
    </article>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="absolute top-3 left-3 rounded-full bg-surface/92 px-3 py-1.5 text-sm leading-none font-semibold">{children}</span>;
}

export function ProductGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-14">{children}</div>;
}
