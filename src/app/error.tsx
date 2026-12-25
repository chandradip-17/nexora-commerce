"use client";

import { useEffect } from "react";
import { Button, EmptyState, LinkButton } from "@/components/ui";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <EmptyState title="That did not load" text="Something broke on this page. Your bag and wishlist are safe."><Button onClick={reset}>Try again</Button><LinkButton href="/" variant="outline">Go home</LinkButton></EmptyState>;
}
