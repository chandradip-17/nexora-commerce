"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const motionFor = {
  right: { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" } },
  left: { initial: { x: "-100%" }, animate: { x: 0 }, exit: { x: "-100%" } },
  center: { initial: { opacity: 0, y: 18, scale: 0.985 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 10, scale: 0.99 } },
};

/** Accessible modal surface: traps focus, closes on Escape, restores focus, locks scroll. */
export function Sheet({ open, onClose, label, side = "right", className, children }: { open: boolean; onClose: () => void; label: string; side?: keyof typeof motionFor; className?: string; children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <SheetBody onClose={onClose} label={label} side={side} className={className}>
          {children}
        </SheetBody>
      )}
    </AnimatePresence>
  );
}

function SheetBody({ onClose, label, side, className, children }: { onClose: () => void; label: string; side: keyof typeof motionFor; className?: string; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const node = panel.current;
    const target = node?.querySelector<HTMLElement>("[data-autofocus]") ?? node;
    target?.focus({ preventScroll: true });
    const { overflow, paddingRight } = document.body.style;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close.current();
      }
      if (e.key !== "Tab" || !node) return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const [first, last] = [items[0], items[items.length - 1]];
      const inside = node.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || document.activeElement === node || !inside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className={clsx("fixed inset-0 z-50 flex", side === "right" && "justify-end", side === "center" && "items-start justify-center overflow-y-auto p-3 md:p-8")}>
      <motion.div className="fixed inset-0 bg-ink/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose} aria-hidden="true" />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        {...motionFor[side]}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className={clsx("relative flex flex-col bg-paper shadow-float outline-none focus-visible:outline-none", side === "center" ? "my-auto w-full rounded-card" : "h-dvh w-full", className)}
      >
        {children}
      </motion.div>
    </div>
  );
}
