import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductView } from "@/components/product-view";
import { colorSrc, getProduct, products } from "@/lib/catalog";

type Props = { params: Promise<{ id: string }> };

export const generateStaticParams = () => products.map((p) => ({ id: p.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct((await params).id);
  return p ? { title: p.name, description: p.description, openGraph: { images: [colorSrc(p)] } } : {};
}

export default async function ProductPage({ params }: Props) {
  const product = getProduct((await params).id);
  if (!product) notFound();
  return <Suspense><ProductView product={product} /></Suspense>;
}
