import type { Metadata } from "next";
import { DemoView } from "@/components/demo-view";

export const metadata: Metadata = { title: "Demo Experience", description: "A guided run through NEXORA in seven steps, from first search to confirmed order." };

export default function Page() {
  return <DemoView />;
}
