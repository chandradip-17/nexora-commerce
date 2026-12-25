"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect } from "react";
import { useStore, type Store } from "@/lib/store";

export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  const cartOpen = useStore((s) => s.cartOpen);
  // The open bag already shows what was added; only Undo still matters there.
  const visible = cartOpen ? toasts.filter((t) => t.action?.label !== "View bag") : toasts;
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-60 flex flex-col items-center gap-2 px-4">
      <AnimatePresence initial={false}>
        {visible.map((t) => <Item key={t.id} toast={t} />)}
      </AnimatePresence>
    </div>
  );
}

function Item({ toast }: { toast: Store["toasts"][number] }) {
  const dismiss = useStore((s) => s.dismissToast);
  useEffect(() => {
    const timer = setTimeout(() => dismiss(toast.id), toast.action ? 6000 : 3800);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: -14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.98 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto flex max-w-[min(30rem,100%)] items-center gap-1 rounded-full bg-ink py-1.5 pr-1.5 pl-5 text-[0.95rem] text-paper shadow-float"
    >
      <span className="py-1.5">{toast.text}</span>
      {toast.action && (
        <button type="button" onClick={() => { toast.action?.run(); dismiss(toast.id); }} className="ml-2 min-h-9 shrink-0 rounded-full bg-paper/12 px-3.5 font-semibold transition-colors hover:bg-paper/22 focus-visible:rounded-full">{toast.action.label}</button>
      )}
      <button type="button" aria-label="Dismiss" onClick={() => dismiss(toast.id)} className="grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-paper/12 focus-visible:rounded-full"><X className="size-4" /></button>
    </motion.div>
  );
}
