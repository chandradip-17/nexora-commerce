"use client";

import { Heart } from "lucide-react";
import { getProduct, getProducts } from "@/lib/catalog";
import { formatPrice, plural } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Spark } from "./brand";
import { ProductCard, ProductGrid } from "./product-card";
import { Button, EmptyState, LinkButton, PageHeader, ProductGridSkeleton } from "./ui";

export function WishlistView() {
  const { wishlist, hydrated, addMany, openAssistant } = useStore();
  if (!hydrated) return <div className="wrap py-16"><ProductGridSkeleton count={4} /></div>;
  if (!wishlist.length) return <EmptyState icon={<Heart />} title="Nothing saved yet" text="Tap the heart on anything you like. NEXORA uses your saves to sharpen its suggestions."><LinkButton href="/shop">Explore the collection</LinkButton></EmptyState>;
  const total = getProducts(wishlist).reduce((n, p) => n + p.price, 0);
  return (
    <>
      <PageHeader title="Wishlist" text={`${plural(wishlist.length, "piece")}, ${formatPrice(total)} in all`}>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="ai" onClick={() => openAssistant("Show me products that match my wishlist")}><Spark />Find matches</Button>
          <Button onClick={() => addMany(wishlist.map((productId) => ({ productId })))}>Add all to bag</Button>
        </div>
      </PageHeader>
      <div className="wrap pb-24"><ProductGrid>{wishlist.map((id) => <ProductCard key={id} product={getProduct(id)!} />)}</ProductGrid></div>
    </>
  );
}
