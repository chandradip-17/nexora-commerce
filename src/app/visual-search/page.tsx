import type { Metadata } from "next";
import { Suspense } from "react";
import { VisualView } from "@/components/visual-view";

export const metadata: Metadata = { title: "Visual search", description: "Upload a picture and find pieces in the store that share its colours and mood." };

export default function Page() {
  return <Suspense><VisualView /></Suspense>;
}
