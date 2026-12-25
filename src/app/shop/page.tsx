import type { Metadata } from "next";
import { Suspense } from "react";
import { Browse } from "@/components/browse";
import { PageHeader, ProductGridSkeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Shop everything", description: "The whole NEXORA collection, with filters for category, price and colour." };

export default function ShopPage() {
  return (
    <>
      <PageHeader title="The collection" text="Everything we carry, in one place. Fewer things, better chosen." />
      <Suspense fallback={<div className="wrap pb-24"><ProductGridSkeleton /></div>}><Browse /></Suspense>
    </>
  );
}
