"use client";

import { Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { trendingSearches } from "./search-overlay";
import { Button, EmptyState, LinkButton } from "./ui";

export function SearchPrompt() {
  const openSearch = useStore((s) => s.openSearch);
  return (
    <EmptyState icon={<Search />} title="What are you looking for?" text="Describe it in a sentence. Colour, product and price all work.">
      <Button onClick={() => openSearch()}>Start searching</Button>
      <LinkButton href={`/search?q=${encodeURIComponent(trendingSearches[0])}`} variant="outline">{trendingSearches[0]}</LinkButton>
    </EmptyState>
  );
}
