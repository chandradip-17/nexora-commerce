"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { X, ZoomIn } from "lucide-react";
import { useRef, useState } from "react";
import { colorSrc, gallerySrc } from "@/lib/catalog";
import type { Product } from "@/lib/types";
import { plateClass, SafeImage } from "./product-image";
import { Sheet } from "./sheet";
import { IconButton } from "./ui";

/** Main image, thumbnails, hover magnifier and a full-screen view. */
export function Gallery({ product, color, compact }: { product: Product; color: string; compact?: boolean }) {
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [full, setFull] = useState(false);
  const [seenColor, setSeenColor] = useState(color);
  const lens = useRef<HTMLDivElement>(null);
  if (seenColor !== color) {
    setSeenColor(color);
    setIndex(0);
  }

  const chosen = product.colors.find((c) => c.image === color) ?? product.colors[0];
  const base = product.colors[0];
  const shots = [
    { src: colorSrc(product, chosen.image), alt: `${product.name} in ${chosen.name}`, contain: product.imageKind === "cutout", note: "" },
    ...product.gallery.map((stem) => ({
      src: gallerySrc(product, stem),
      alt: stem === "detail" ? `Close view of ${product.name}` : `${product.name} photographed in place`,
      contain: false,
      note: chosen.image === base.image ? "" : `Shown in ${base.name}`,
    })),
  ];
  const shot = shots[Math.min(index, shots.length - 1)];

  return (
    <div className={clsx("grid gap-3", !compact && "lg:grid-cols-[5rem_minmax(0,1fr)]")}>
      <div
        className={clsx("relative overflow-hidden", compact ? "aspect-square rounded-card" : "aspect-4/5 rounded-card lg:order-2 lg:aspect-auto lg:h-[min(48rem,calc(100dvh-9rem))]", plateClass[product.plate])}
        onMouseEnter={() => setZoomed(true)}
        onMouseLeave={() => setZoomed(false)}
        onMouseMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          if (lens.current) lens.current.style.transformOrigin = `${((e.clientX - box.left) / box.width) * 100}% ${((e.clientY - box.top) / box.height) * 100}%`;
        }}
      >
        <div ref={lens} className={clsx("absolute inset-0 transition-transform duration-300 ease-out", zoomed && !compact && "[@media(hover:hover)]:scale-[1.9]")}>
          <AnimatePresence initial={false}>
            <motion.div key={shot.src} className="absolute inset-0" initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
              <SafeImage src={shot.src} alt={shot.alt} sizes={compact ? "(min-width: 768px) 30rem, 92vw" : "(min-width: 1024px) 50vw, 94vw"} priority={!compact && index === 0} fit={shot.contain ? "contain" : "cover"} />
            </motion.div>
          </AnimatePresence>
        </div>
        {shot.note && <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-surface/92 px-3 py-1.5 text-sm font-medium">{shot.note}</span>}
        {!compact && <IconButton label="View full screen" onClick={() => setFull(true)} className="absolute! right-3 bottom-3 bg-surface/92 hover:bg-ink hover:text-paper"><ZoomIn className="size-5" /></IconButton>}
      </div>
      {shots.length > 1 && (
        <div className={clsx("flex gap-3", !compact && "lg:order-1 lg:flex-col")} role="group" aria-label="Product images">
          {shots.map((s, i) => (
            <button key={s.src} type="button" onClick={() => setIndex(i)} aria-label={`Show image ${i + 1}: ${s.alt}`} aria-current={i === index} className={clsx("relative h-24 w-20 overflow-hidden rounded-inner ring-offset-2 ring-offset-paper focus-visible:rounded-inner", plateClass[product.plate], i === index && "ring-2 ring-ink")}>
              <SafeImage src={s.src} alt="" sizes="80px" fit={s.contain ? "contain" : "cover"} />
            </button>
          ))}
        </div>
      )}
      <Sheet open={full} onClose={() => setFull(false)} label={`${product.name}, full screen`} side="center" className={clsx("aspect-square max-h-[92dvh] max-w-[92dvh] overflow-hidden", plateClass[product.plate])}>
        <SafeImage src={shot.src} alt={shot.alt} sizes="92vh" fit="contain" />
        <IconButton label="Close" onClick={() => setFull(false)} className="absolute! top-3 right-3 bg-surface/92"><X className="size-5" /></IconButton>
      </Sheet>
    </div>
  );
}
