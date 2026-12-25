import type { Metadata } from "next";
import { EmptyState, LinkButton } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return <EmptyState title="This shelf is empty" text="The page you were after has moved or never existed. The rest of the store is right where you left it."><LinkButton href="/shop">Explore the collection</LinkButton><LinkButton href="/" variant="outline">Go home</LinkButton></EmptyState>;
}
