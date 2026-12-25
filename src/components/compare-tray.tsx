"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { getProducts } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { Thumb } from "./product-image";
import { IconButton, LinkButton } from "./ui";

/** Only where people are still choosing. */
export const trayShows = (path: string) => path === "/" || /^\/(shop|category|product|search|wishlist|visual-search)/.test(path);

export function CompareTray() {
  const ids = useStore((s) => s.compare);
  const touring = useStore((s) => s.tour !== null);
  const { toggleCompare, setCompare } = useStore.getState();
  const pathname = usePathname();
  const show = ids.length > 0 && trayShows(pathname);
  return (
    <AnimatePresence>
      {show && (
        <motion.aside aria-label="Products to compare" initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className={clsx("fixed bottom-4 left-4 z-30 flex items-center gap-2 rounded-card bg-surface p-2 shadow-float md:left-1/2 md:-translate-x-1/2", touring && "max-md:hidden")}>
          {getProducts(ids).map((p) => (
            <button key={p.id} type="button" onClick={() => toggleCompare(p.id)} aria-label={`Remove ${p.name} from compare`} className="group relative rounded-inner focus-visible:rounded-inner">
              <Thumb product={p} className="h-15 w-12" size="60px" />
              <span className="absolute inset-0 grid place-items-center rounded-inner bg-ink/55 text-paper opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><X className="size-4" /></span>
            </button>
          ))}
          {ids.length < 2 ? <p className="px-2 text-sm text-muted">Pick one more to compare</p> : <LinkButton href="/compare" className="ml-1">Compare {ids.length}</LinkButton>}
          <IconButton label="Clear compare" onClick={() => setCompare([])}><X className="size-4" /></IconButton>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
