"use client";

import { AssistantChat, ClearChat, ModeBadge } from "./assistant";
import { Spark } from "./brand";

export function AssistantPage() {
  return (
    <section className="flex h-[calc(100dvh-4.5rem)] min-h-120 flex-col">
      <header className="wrap flex items-center gap-3 py-4"><Spark className="size-5 text-violet" /><h1 className="text-lg font-semibold">NEXORA AI</h1><ModeBadge /><div className="ml-auto"><ClearChat /></div></header>
      <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col"><AssistantChat page /></div>
    </section>
  );
}
