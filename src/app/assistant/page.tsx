import type { Metadata } from "next";
import { AssistantPage } from "@/components/assistant-page";

export const metadata: Metadata = { title: "NEXORA AI", description: "Describe what you need and get picks from the NEXORA catalog, with reasons." };

export default function Page() {
  return <AssistantPage />;
}
