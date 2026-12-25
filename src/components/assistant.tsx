"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Check, Maximize2, Plus, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ask, loadMode, retry, useAssistant } from "@/lib/assistant/client";
import type { AssistantReply } from "@/lib/assistant/types";
import { BUNDLE_CODE } from "@/lib/bundles";
import { getProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { useStore, type ChatMessage } from "@/lib/store";
import { Spark } from "./brand";
import { Thumb } from "./product-image";
import { Button, IconButton, LinkButton } from "./ui";

export const starterPrompts = [
  "Find a premium gift under ₹5,000",
  "Build a minimalist desk setup",
  "Recommend wireless headphones for travel",
  "Compare these options",
];

export function AssistantPanel() {
  const open = useStore((s) => s.assistantOpen);
  const set = useStore((s) => s.set);
  const openAssistant = useStore((s) => s.openAssistant);
  const pathname = usePathname();
  const onPage = pathname === "/assistant";
  const tray = useStore((s) => s.compare.length > 0 || s.tour !== null);
  const panel = useRef<HTMLElement>(null);
  const close = () => set({ assistantOpen: false });

  useEffect(() => {
    if (!open || onPage) return;
    const before = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      const s = useStore.getState();
      if (e.key === "Escape" && !s.cartOpen && !s.searchOpen && !s.quickView) s.set({ assistantOpen: false });
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (panel.current?.contains(document.activeElement) || document.activeElement === document.body) before?.focus?.({ preventScroll: true });
    };
  }, [open, onPage]);

  if (onPage) return null;
  return (
    <>
      <AnimatePresence>
        {!open && pathname !== "/checkout" && (
          <motion.button
            type="button"
            aria-label="Ask NEXORA AI"
            onClick={() => openAssistant()}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className={clsx("fixed right-4 bottom-4 z-30 grid size-14 place-items-center rounded-full bg-violet text-surface shadow-float transition-colors hover:bg-violet-deep focus-visible:rounded-full md:right-6 md:bottom-6", tray && "max-md:hidden")}
          >
            <Spark className="size-6" />
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.section
            ref={panel}
            role="dialog"
            aria-label="NEXORA AI"
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-45 flex origin-bottom-right flex-col overflow-hidden bg-paper shadow-float sm:inset-auto sm:right-5 sm:bottom-5 sm:h-[min(46rem,calc(100dvh-7rem))] sm:w-[27rem] sm:rounded-card"
          >
            <header className="flex items-center gap-2.5 border-b border-rule py-3 pr-2.5 pl-5">
              <Spark className="size-5 text-violet" />
              <h2 className="font-display text-lg font-semibold">NEXORA AI</h2>
              <ModeBadge />
              <div className="ml-auto flex">
                <ClearChat />
                <Link href="/assistant" onClick={close} aria-label="Open full page" title="Open full page" className="grid size-11 place-items-center rounded-full transition-colors hover:bg-ink/7 focus-visible:rounded-full"><Maximize2 className="size-4.5" /></Link>
                <IconButton label="Close assistant" onClick={close}><X className="size-5" /></IconButton>
              </div>
            </header>
            <AssistantChat />
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}

export function ModeBadge() {
  const mode = useAssistant((s) => s.mode);
  if (mode !== "demo") return null;
  return <span title="No AI key is configured, so replies come from NEXORA’s built-in catalog engine" className="rounded-full bg-lavender px-2.5 py-1 text-sm leading-none font-semibold text-violet-deep">Demo mode</span>;
}

export function ClearChat() {
  const any = useStore((s) => s.chat.length > 0);
  const pending = useAssistant((s) => s.pending);
  if (!any) return null;
  return <IconButton label="Start a new chat" disabled={pending} onClick={() => useStore.getState().set({ chat: [], chatState: { lastIds: [] } })}><RotateCcw className="size-4.5" /></IconButton>;
}

export function AssistantChat({ page }: { page?: boolean }) {
  const chat = useStore((s) => s.chat);
  const prompt = useStore((s) => s.assistantPrompt);
  const { pending, mode } = useAssistant();
  const [text, setText] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const last = chat.at(-1);

  useEffect(() => {
    void loadMode();
    input.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!prompt) return;
    useStore.getState().set({ assistantPrompt: null });
    void ask(prompt);
  }, [prompt]);

  // Show a new answer from its first line, not its last.
  useEffect(() => {
    const node = log.current;
    if (!node) return;
    const target = last?.role === "assistant" ? node.querySelector<HTMLElement>(`[data-message="${last.id}"]`) : null;
    node.scrollTo({ top: target && target.offsetHeight > node.clientHeight * 0.7 ? target.offsetTop - 16 : node.scrollHeight, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [last, pending]);

  const send = () => {
    if (!text.trim() || pending) return;
    void ask(text);
    setText("");
  };
  const followUps = !pending && last?.role === "assistant" ? (last.reply?.followUps ?? []) : [];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={log} role="log" aria-live="polite" aria-label="Conversation" className={clsx("relative flex-1 overflow-y-auto px-5 py-6", page && "md:px-8")}>
        {chat.length === 0 && (
          <div className={clsx("flex min-h-full flex-col justify-end", page && "md:justify-center")}>
            <p className={clsx("font-display font-semibold", page ? "text-section" : "text-title")}>What are you looking for?</p>
            <p className="mt-3 max-w-md text-muted">
              Describe it the way you would to a friend. I only suggest things NEXORA actually stocks, at the price on the shelf.
              {mode === "demo" && " This is demo mode: answers come from the built-in catalog engine."}
            </p>
            <div className="mt-6 flex flex-col items-start gap-2">
              {starterPrompts.slice(0, 3).map((p) => <Prompt key={p} text={p} />)}
            </div>
          </div>
        )}
        <div className={clsx("flex flex-col gap-6", page && "mx-auto max-w-3xl")}>
          {chat.map((m) => <Message key={m.id} message={m} />)}
          {pending && (
            <div role="status" className="flex items-center gap-1.5 py-2">
              <span className="sr-only">NEXORA AI is looking through the catalog</span>
              {[0, 1, 2].map((i) => <span key={i} className="size-2 animate-dots rounded-full bg-violet" style={{ animationDelay: `${i * 0.14}s` }} />)}
            </div>
          )}
        </div>
      </div>
      <div className={clsx("border-t border-rule bg-surface px-4 pt-3 pb-4", page && "md:px-8")}>
        <div className={clsx(page && "mx-auto max-w-3xl")}>
          {followUps.length > 0 && (
            <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 py-1">{followUps.map((f) => <Prompt key={f} text={f} />)}</div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 rounded-[1.5rem] border border-rule-strong bg-paper py-1 pr-1 pl-4 focus-within:border-violet">
            <label htmlFor="assistant-input" className="sr-only">Message NEXORA AI</label>
            <textarea
              ref={input}
              id="assistant-input"
              rows={1}
              maxLength={500}
              value={text}
              placeholder="Ask for anything in the store"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
              className="field-sizing-content max-h-32 min-h-11 flex-1 resize-none bg-transparent py-2.5 outline-none placeholder:text-gray focus-visible:outline-none"
            />
            <button type="submit" aria-label="Send" disabled={!text.trim() || pending} className="grid size-11 shrink-0 place-items-center rounded-full bg-violet text-surface transition-colors hover:bg-violet-deep focus-visible:rounded-full disabled:bg-ink/12 disabled:text-muted"><ArrowUp className="size-5" /></button>
          </form>
        </div>
      </div>
    </div>
  );
}

function Prompt({ text }: { text: string }) {
  return <button type="button" onClick={() => void ask(text)} className="min-h-10 shrink-0 rounded-full bg-lavender px-4 py-2 text-left text-[0.95rem] font-medium text-violet-deep transition-colors hover:bg-lavender-2 focus-visible:rounded-full">{text}</button>;
}

function Message({ message }: { message: ChatMessage }) {
  if (message.role === "user") return <p className="max-w-[85%] self-end rounded-card rounded-br-md bg-ink px-4 py-2.5 whitespace-pre-line text-paper">{message.text}</p>;
  return (
    <motion.div data-message={message.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <p className={clsx("whitespace-pre-line", message.error && "text-danger")} role={message.error ? "alert" : undefined}>{message.text}</p>
      {message.error && <Button size="sm" variant="outline" className="mt-3" onClick={retry}>Try again</Button>}
      {message.reply && message.reply.products.length > 0 && <Products reply={message.reply} />}
    </motion.div>
  );
}

function Products({ reply }: { reply: AssistantReply }) {
  const router = useRouter();
  const { addToCart, addMany, setCompare, set } = useStore.getState();
  const inBag = useStore((s) => s.cart);
  const items = reply.products.flatMap((r) => { const product = getProduct(r.id); return product ? [{ ...r, product }] : []; });
  const total = items.reduce((n, i) => n + i.product.price, 0);
  const closeOnMobile = () => window.innerWidth < 640 && set({ assistantOpen: false });
  return (
    <div className="mt-4">
      <ul className="border-t border-rule">
        {items.map(({ product: p, color, reason }) => {
          const added = inBag.some((l) => l.productId === p.id);
          return (
            <li key={p.id} className="flex items-center gap-3.5 border-b border-rule py-3">
              <Link href={`/product/${p.id}${color ? `?color=${color}` : ""}`} onClick={closeOnMobile} className="flex min-w-0 flex-1 items-center gap-3.5 rounded-inner">
                <Thumb product={p} color={color} className="h-22 w-18" size="90px" />
                <span className="min-w-0">
                  <span className="block font-semibold">{p.name}</span>
                  <span className="block font-semibold tabular-nums">{formatPrice(p.price)}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-muted">{reason}</span>
                </span>
              </Link>
              <button type="button" disabled={p.stock === 0} onClick={() => addToCart(p.id, color)} aria-label={added ? `Add another ${p.name}` : `Add ${p.name} to bag`} className={clsx("grid size-10 shrink-0 place-items-center rounded-full transition-colors focus-visible:rounded-full disabled:opacity-40", added ? "bg-ink text-paper" : "border border-rule-strong hover:border-ink")}>
                {added ? <Check className="size-4.5" /> : <Plus className="size-4.5" />}
              </button>
            </li>
          );
        })}
      </ul>
      {reply.layout === "bundle" && items.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p><span className="text-muted">Set total </span><strong className="tabular-nums">{formatPrice(total)}</strong></p>
          <div className="flex gap-2">
            {reply.bundleTheme && <LinkButton size="sm" variant="outline" href={`/bundles?theme=${reply.bundleTheme}`} onClick={closeOnMobile}>Adjust</LinkButton>}
            <Button size="sm" onClick={() => addMany(items.map((i) => ({ productId: i.id, color: i.color })), items.length >= 3 ? BUNDLE_CODE : undefined)}>Add the set</Button>
          </div>
        </div>
      )}
      {(reply.layout === "comparison" || (reply.layout === "list" && items.length > 1)) && (
        <Button size="sm" variant="outline" className="mt-4" onClick={() => { setCompare(items.slice(0, 3).map((i) => i.id)); closeOnMobile(); router.push("/compare"); }}>Compare side by side</Button>
      )}
    </div>
  );
}
