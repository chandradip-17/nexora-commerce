import { products } from "../data/products.ts";
import type { CategorySlug, Product } from "./types.ts";

export { products };

const byId = new Map(products.map((p) => [p.id, p]));

export const getProduct = (id: string) => byId.get(id);

export const getProducts = (ids: readonly string[]) =>
  ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));

export interface Category {
  slug: CategorySlug;
  name: string;
  line: string;
  description: string;
  image: string;
  alt: string;
}

export const categories: Category[] = [
  {
    slug: "electronics",
    name: "Electronics",
    line: "Sound, screens and the tools of the desk",
    description: "Headphones, speakers and desk tools chosen for how they feel on day three hundred.",
    image: "/images/scenes/desk-evening.webp",
    alt: "A laptop and phone on a wooden desk under a warm bulb",
  },
  {
    slug: "fashion",
    name: "Fashion",
    line: "Layers, leather and very good cotton",
    description: "A small wardrobe of pieces that work together and wear in, not out.",
    image: "/images/scenes/rail.webp",
    alt: "Neutral clothes hanging from a branch rail",
  },
  {
    slug: "accessories",
    name: "Accessories",
    line: "What you carry, wear and reach for",
    description: "Bags, watches and eyewear that finish a day properly.",
    image: "/images/scenes/sunglasses-shore.webp",
    alt: "Clear-framed sunglasses on sand beside the sea",
  },
  {
    slug: "home",
    name: "Home & Lifestyle",
    line: "Rooms that feel like you live there",
    description: "Lighting, ceramics and furniture for rooms with people in them.",
    image: "/images/scenes/sofa-pampas.webp",
    alt: "A tan sofa beside a glass vase of pampas grass",
  },
  {
    slug: "beauty",
    name: "Beauty & Wellness",
    line: "Small rituals, short ingredient lists",
    description: "Skincare, scent and movement, with ingredients you can pronounce.",
    image: "/images/scenes/serum-leaf.webp",
    alt: "A glass dropper bottle on wood with eucalyptus",
  },
];

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const categoryName = (slug: CategorySlug) => getCategory(slug)?.name ?? slug;

export const colorSrc = (p: Product, image = p.colors[0].image) => `/images/products/${p.id}/${image}.webp`;
export const gallerySrc = (p: Product, stem: string) => `/images/products/${p.id}/${stem}.webp`;
/** Transparent version, available for every cutout product and a few photographed ones. */
const photoCutouts = new Set(["harbour-sofa", "court-sneaker", "dew-serum", "dome-pendant"]);
export const cutoutSrc = (p: Product, image = p.colors[0].image): string | null =>
  p.imageKind === "cutout" ? colorSrc(p, image) : photoCutouts.has(p.id) ? `/images/products/${p.id}/cutout.webp` : null;

export const maxPrice = Math.max(...products.map((p) => p.price));
