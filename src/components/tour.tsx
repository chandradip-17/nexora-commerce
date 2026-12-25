"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { tourSteps } from "@/lib/tour";
import { resetStore } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { Button, IconButton } from "./ui";

/** Guided demo. Every step drives the real interface, so nothing here is staged. */
export function Tour() {
  const step = useStore((s) => s.tour);
  const setTour = useStore((s) => s.setTour);
  const cartOpen = useStore((s) => s.cartOpen);
  const orders = useStore((s) => s.orders.length);
  const pathname = usePathname();
  const router = useRouter();
  const current = step === null ? undefined : tourSteps[step];
  const finished = step === tourSteps.length - 1 && orders > 0 && pathname.startsWith("/order/");

  useEffect(() => {
    if (finished) useStore.getState().set({ assistantOpen: false, cartOpen: false });
  }, [finished]);

  const go = (next: number) => {
    useStore.getState().set({ cartOpen: false, assistantOpen: false, searchOpen: false, quickView: null });
    setTour(next);
    tourSteps[next].enter?.(router);
  };

  return (
    <AnimatePresence>
      {current && (
        <motion.aside
          aria-label="Demo Experience"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={clsx("fixed inset-x-3 bottom-3 z-40 rounded-card bg-ink p-5 text-paper shadow-float sm:right-auto sm:bottom-5 sm:left-5 sm:w-88", cartOpen && "lg:z-55")}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-dark tabular-nums">{finished ? "Finished" : `Step ${step! + 1} of ${tourSteps.length}`}</p>
            <IconButton label="End the tour" className="-my-2 -mr-2 hover:bg-paper/12" onClick={() => setTour(null)}><X className="size-5" /></IconButton>
          </div>
          <div className="mt-2 flex gap-1" aria-hidden="true">
            {tourSteps.map((s, i) => <span key={s.title} className={`h-1 flex-1 rounded-full ${finished || i <= step! ? "bg-violet" : "bg-paper/18"}`} />)}
          </div>
          <div aria-live="polite">
            <h2 className="mt-4 text-xl">{finished ? "That is the whole journey" : current.title}</h2>
            <p className="mt-2 text-[0.95rem] text-muted-dark">{finished ? "From a blank search to a confirmed order. Reset to put the store back the way you found it." : current.text}</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {finished ? (
              <Button variant="paper" onClick={async () => { if (await resetStore()) router.push("/demo"); }}><Check className="size-4" />Reset the demo</Button>
            ) : (
              <>
                {current.action && <Button variant="ai" onClick={() => current.action!.run(router)}>{current.action.label}</Button>}
                {step! < tourSteps.length - 1 && <Button variant={current.action ? "ghostDark" : "paper"} onClick={() => go(step! + 1)}>Next</Button>}
                {step! > 0 && !current.action && <Button variant="ghostDark" onClick={() => go(step! - 1)}>Back</Button>}
              </>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
