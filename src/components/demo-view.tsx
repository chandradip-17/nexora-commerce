"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { resetStore } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { tourSteps } from "@/lib/tour";
import { Button } from "./ui";

export function DemoView() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const { setTour, toast } = useStore.getState();
  const start = async (step: number) => {
    if (step === 0 && !(await resetStore())) return;
    setTour(step);
    tourSteps[step].enter?.(router);
  };
  return (
    <div className="wrap pt-12 pb-24 md:pt-20">
      <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-24">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h1 className="text-page">Seven steps, start to finish</h1>
          <p className="mt-6 max-w-md text-lg text-muted">A guided run through the real store. Every step works without an internet connection or an API key once the site is running.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => void start(0)}>Start the tour</Button>
            {confirming
              ? <Button size="lg" variant="outline" className="border-danger! text-danger" onClick={async () => { setConfirming(false); if (await resetStore()) toast("The store is back to its starting state"); }}>Yes, clear everything</Button>
              : <Button size="lg" variant="outline" onClick={() => setConfirming(true)}>Reset the demo</Button>}
          </div>
          <p className="mt-4 min-h-12 max-w-md text-[0.95rem] text-muted" role="status">{confirming ? "This clears the bag, wishlist, orders, chat and preferences in this browser. If you are signed in, it signs you out and leaves your account as it is." : "Starting the tour also resets the store, so every run looks the same."}</p>
        </div>
        <ol className="border-t border-rule">
          {tourSteps.map((s, i) => (
            <li key={s.title} className="border-b border-rule">
              <button type="button" onClick={() => void start(i)} className="group grid w-full grid-cols-[3.5rem_minmax(0,1fr)] items-baseline gap-2 py-6 text-left">
                <span className="font-display text-title font-semibold text-violet tabular-nums">{i + 1}</span>
                <span><span className="block font-display text-title font-semibold underline-offset-4 group-hover:underline">{s.title}</span><span className="mt-2 block text-muted">{s.text}</span></span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
