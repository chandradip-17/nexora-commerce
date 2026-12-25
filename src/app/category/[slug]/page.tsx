import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Browse } from "@/components/browse";
import { SafeImage } from "@/components/product-image";
import { ProductGridSkeleton } from "@/components/ui";
import { categories, getCategory } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => categories.map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = getCategory((await params).slug);
  return category ? { title: category.name, description: category.description } : {};
}

export default async function CategoryPage({ params }: Props) {
  const category = getCategory((await params).slug);
  if (!category) notFound();
  return (
    <>
      <header className="wrap pt-6 pb-12 md:pb-16">
        <div className="relative grid min-h-[24rem] overflow-hidden rounded-card bg-ink md:min-h-[30rem]">
          <SafeImage src={category.image} alt={category.alt} sizes="92vw" priority />
          <div className="absolute inset-0 bg-linear-to-t from-ink/85 via-ink/30 to-transparent" />
          <div className="relative self-end p-6 text-paper md:p-12">
            <h1 className="text-page">{category.name}</h1>
            <p className="mt-4 max-w-lg text-lg">{category.description}</p>
          </div>
        </div>
      </header>
      <Suspense fallback={<div className="wrap pb-24"><ProductGridSkeleton /></div>}><Browse category={category.slug} /></Suspense>
    </>
  );
}
