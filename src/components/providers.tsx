"use client";

import { MotionConfig } from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { startSupabaseSync, syncFromSupabase } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { AssistantPanel } from "./assistant";
import { CartDrawer } from "./cart-drawer";
import { CompareTray } from "./compare-tray";
import { QuickView } from "./quick-view";
import { SearchOverlay } from "./search-overlay";
import { Toasts } from "./toasts";
import { Tour } from "./tour";

export function Providers({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    void Promise.resolve(useStore.persist.rehydrate()).then(() => {
      useStore.setState({ hydrated: true });
      void syncFromSupabase();
    });
    return startSupabaseSync();
  }, []);

  useEffect(() => {
    useStore.setState({ quickView: null, searchOpen: false, cartOpen: false });
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const s = useStore.getState();
        if (s.searchOpen) s.set({ searchOpen: false });
        else s.openSearch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {children}
      <CompareTray />
      <Tour />
      <AssistantPanel />
      <QuickView />
      <CartDrawer />
      <SearchOverlay />
      <Toasts />
    </MotionConfig>
  );
}
