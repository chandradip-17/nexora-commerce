"use client";

import { create } from "zustand";
import { useStore } from "../store.ts";
import type { AssistantReply } from "./types.ts";

interface Status {
  pending: boolean;
  mode: "ai" | "demo" | null;
}
export const useAssistant = create<Status>()(() => ({ pending: false, mode: null }));

export async function loadMode() {
  if (useAssistant.getState().mode) return;
  try {
    const { mode } = await (await fetch("/api/assistant")).json();
    useAssistant.setState({ mode });
  } catch {
    useAssistant.setState({ mode: "demo" });
  }
}

let turn = 0;
const nextId = () => `m${Date.now()}-${++turn}`;

/** A reply that lands within a frame reads as a glitch, so give each turn a short beat. */
const beat = (since: number) => new Promise((r) => setTimeout(r, Math.max(0, 420 - (performance.now() - since))));

export async function ask(input: string) {
  const text = input.trim().slice(0, 500);
  if (!text || useAssistant.getState().pending) return;
  const s = useStore.getState();
  const chat = [...s.chat.filter((m) => !m.error), { id: nextId(), role: "user" as const, text }];
  s.set({ chat });
  useAssistant.setState({ pending: true });
  const started = performance.now();
  const context = {
    wishlist: s.wishlist.slice(0, 50), cart: s.cart.map((l) => l.productId).slice(0, 50), viewed: s.viewed,
    aesthetics: s.preferences.aesthetics, interests: s.preferences.interests, budget: s.preferences.budget,
  };

  let reply: AssistantReply | undefined;
  let error: string | undefined;
  try {
    const res = await fetch("/api/assistant", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: chat.slice(-12).map((m) => ({ role: m.role, text: m.text.slice(0, 1000) })), context, state: s.chatState }),
      signal: AbortSignal.timeout(45_000),
    });
    const data = await res.json();
    if (res.ok) reply = data;
    else error = data.error;
  } catch {
    // Offline or timed out: the same catalog engine runs in the browser.
    const { localAssistant } = await import("./local.ts");
    reply = localAssistant(text, context, s.chatState);
  }
  await beat(started);

  const now = useStore.getState();
  if (reply) {
    for (const id of reply.addToCart ?? []) now.addToCart(id, reply.products.find((p) => p.id === id)?.color, 1, { silent: true });
    now.set({ chat: [...useStore.getState().chat, { id: nextId(), role: "assistant", text: reply.text, reply }], chatState: reply.state });
    useAssistant.setState({ pending: false, mode: reply.mode });
  } else {
    now.set({ chat: [...now.chat, { id: nextId(), role: "assistant", text: error ?? "Something went wrong on our side. Try that again.", error: true }] });
    useAssistant.setState({ pending: false });
  }
}

export function retry() {
  const { chat, set } = useStore.getState();
  const last = chat.findLast((m) => m.role === "user");
  if (!last) return;
  set({ chat: chat.slice(0, chat.indexOf(last)) });
  void ask(last.text);
}
