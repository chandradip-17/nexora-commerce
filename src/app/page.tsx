import { Hero } from "@/components/home/hero";
import { BundleFeature, CategoryIndex, Curated, SayIt, Trending, VisualStrip } from "@/components/home/sections";

export default function Home() {
  return (
    <>
      <Hero />
      <CategoryIndex />
      <Trending />
      <SayIt />
      <Curated />
      <BundleFeature />
      <VisualStrip />
    </>
  );
}
