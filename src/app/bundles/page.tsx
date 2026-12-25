import type { Metadata } from "next";
import { Suspense } from "react";
import { BundlesView } from "@/components/bundles-view";

export const metadata: Metadata = { title: "Smart bundles", description: "Pick a theme and a budget. NEXORA builds the set and prices it live." };

export default function Page() {
  return <Suspense><BundlesView /></Suspense>;
}
