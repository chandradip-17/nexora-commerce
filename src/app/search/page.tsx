import type { Metadata } from "next";
import { Suspense } from "react";
import { Browse } from "@/components/browse";
import { SearchPrompt } from "@/components/search-prompt";
import { ProductGridSkeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Search results", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 200) ?? "";
  if (!q) return <SearchPrompt />;
  return (
    <>
      <header className="wrap pt-10 pb-8 md:pt-16 md:pb-10"><h1 className="text-page">“{q}”</h1></header>
      <Suspense fallback={<div className="wrap pb-24"><ProductGridSkeleton /></div>}><Browse mode="search" /></Suspense>
    </>
  );
}
