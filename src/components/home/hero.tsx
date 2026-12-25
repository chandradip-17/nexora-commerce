"use client";

import clsx from "clsx";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";
import { getProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Spark } from "../brand";
import { Cutout } from "../product-image";
import { Button, LinkButton } from "../ui";

interface Piece { id: string; color?: string; x: number; y: number; size: number; z: number; depth: number; turn?: number }

/** x and y are the centre of each piece, in percent of the stage. size is percent of stage width. */
const moods: { id: string; label: string; prompt: string; pieces: Piece[] }[] = [
  {
    id: "desk",
    label: "Quiet desk",
    prompt: "Build a minimalist desk setup",
    pieces: [
      { id: "arc-lamp", color: "violet", x: 23, y: 49, size: 48, z: 1, depth: 10 },
      { id: "halo-over-ear", x: 65, y: 31, size: 62, z: 3, depth: 26, turn: 6 },
      { id: "slate-84", x: 56, y: 80, size: 60, z: 4, depth: 18, turn: -5 },
      { id: "glide-mouse", color: "violet", x: 92, y: 62, size: 24, z: 5, depth: 30, turn: 10 },
      { id: "bloom-planter", color: "lilac", x: 13, y: 80, size: 26, z: 5, depth: 14 },
    ],
  },
  {
    id: "weekend",
    label: "Weekend away",
    prompt: "Pack me for a weekend away under ₹16,000",
    pieces: [
      { id: "drift-backpack", x: 43, y: 40, size: 62, z: 2, depth: 14 },
      { id: "trail-flask", color: "violet", x: 78, y: 37, size: 42, z: 3, depth: 22, turn: 7 },
      { id: "round-sunglasses", x: 83, y: 76, size: 34, z: 5, depth: 30, turn: -8 },
      { id: "court-sneaker", x: 54, y: 78, size: 38, z: 4, depth: 24, turn: 76 },
      { id: "pebble-buds", color: "lilac", x: 13, y: 82, size: 24, z: 5, depth: 18 },
    ],
  },
  {
    id: "home",
    label: "Slower home",
    prompt: "Help me make my living room feel calmer",
    pieces: [
      { id: "harbour-sofa", x: 50, y: 66, size: 82, z: 3, depth: 12 },
      { id: "dome-pendant", x: 42, y: 22, size: 34, z: 2, depth: 26 },
      { id: "quiet-clock", x: 78, y: 26, size: 26, z: 1, depth: 8 },
      { id: "amphora-vase", color: "lilac", x: 93, y: 70, size: 29, z: 4, depth: 20 },
      { id: "shell-chair", color: "moss", x: 9, y: 78, size: 32, z: 4, depth: 22 },
    ],
  },
];

export function Hero() {
  const [mood, setMood] = useState(moods[0]);
  const openAssistant = useStore((s) => s.openAssistant);
  const reduce = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const px = useSpring(useMotionValue(0), { stiffness: 70, damping: 18 });
  const py = useSpring(useMotionValue(0), { stiffness: 70, damping: 18 });
  const total = mood.pieces.reduce((n, p) => n + (getProduct(p.id)?.price ?? 0), 0);

  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-clip bg-lavender"
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        px.set(e.clientX / window.innerWidth - 0.5);
        py.set(e.clientY / window.innerHeight - 0.5);
      }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_72%_42%,var(--color-surface),transparent_70%)] opacity-80" aria-hidden="true" />
      <div className="wrap relative grid gap-x-4 pt-7 pb-8 lg:min-h-[min(52rem,calc(100svh-4.5rem))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:grid-rows-[auto_1fr] lg:pt-9 lg:pb-9">
        <h1 id="hero-title" className="relative z-0 text-hero max-lg:text-[min(17vw,8.5rem)] lg:col-span-2 lg:col-start-1 lg:row-start-1">
          Shopping,<br />reimagined.
        </h1>

        <div ref={stage} className="relative z-10 mx-auto mt-2 aspect-[1.08] w-full max-w-160 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:mr-0 lg:max-w-none lg:self-end">
          <AnimatePresence initial={false} mode="popLayout">
            {mood.pieces.map((p, i) => <StagePiece key={`${mood.id}-${p.id}`} piece={p} index={i} px={px} py={py} />)}
          </AnimatePresence>
        </div>

        <div className="relative z-20 mt-6 flex flex-col justify-end lg:col-start-1 lg:row-start-2 lg:mt-0">
          <p className="max-w-md text-lg leading-snug md:text-xl">Tell NEXORA what the moment calls for. It finds the pieces, shows its reasoning and keeps to your budget.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <LinkButton href="/shop" size="lg">Explore Collection</LinkButton>
            <Button size="lg" variant="ai" onClick={() => openAssistant()}><Spark />Ask NEXORA AI</Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 lg:mt-10">
            <div role="group" aria-label="Choose a mood" className="flex max-w-full rounded-full bg-surface/75 p-1">
              {moods.map((m) => (
                <button key={m.id} type="button" aria-pressed={m.id === mood.id} onClick={() => setMood(m)} className={clsx("relative min-h-10 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:rounded-full sm:px-4 sm:text-[0.95rem]", m.id === mood.id ? "text-paper" : "hover:text-violet-deep")}>
                  {m.id === mood.id && <motion.span layoutId="mood" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} />}
                  <span className="relative">{m.label}</span>
                </button>
              ))}
            </div>
            <p className="tabular-nums" aria-live="polite"><span className="text-muted">All five </span><strong>{formatPrice(total)}</strong></p>
          </div>
        </div>
      </div>
    </section>
  );
}

function StagePiece({ piece, index, px, py }: { piece: Piece; index: number; px: MotionValue<number>; py: MotionValue<number> }) {
  const product = getProduct(piece.id)!;
  const x = useTransform(px, (v) => v * -piece.depth);
  const y = useTransform(py, (v) => v * -piece.depth);
  return (
    <motion.div
      className="pointer-events-none absolute"
      style={{ width: `${piece.size}%`, left: `${piece.x - piece.size / 2}%`, top: `${piece.y}%`, zIndex: piece.z }}
      initial={{ opacity: 0, scale: 0.7, y: 60, rotate: (piece.turn ?? 0) - 14 }}
      animate={{ opacity: 1, scale: 1, y: 0, rotate: 0, transition: { duration: 0.85, delay: 0.08 + index * 0.06, ease: [0.22, 1, 0.36, 1] } }}
      exit={{ opacity: 0, scale: 0.8, y: -40, transition: { duration: 0.28, delay: index * 0.02 } }}
    >
      <motion.div style={{ x, y }}>
        <div className="aspect-square -translate-y-1/2">
          <div className="relative size-full animate-float" style={{ animationDelay: `${index * -1.7}s` }}>
            <div className="absolute inset-0" style={{ rotate: `${piece.turn ?? 0}deg` }}>
              <Cutout product={product} color={piece.color} sizes="(min-width: 1024px) 34vw, 60vw" priority={piece.z >= 3} />
            </div>
            <Link href={`/product/${product.id}${piece.color ? `?color=${piece.color}` : ""}`} aria-label={`${product.name}, ${formatPrice(product.price)}`} className="group pointer-events-auto absolute inset-[18%] rounded-card focus-visible:rounded-card">
              <span className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 scale-95 flex-col items-center rounded-inner bg-ink px-4 py-2 text-sm whitespace-nowrap text-paper opacity-0 shadow-float transition-[opacity,transform] duration-200 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100">
                <span className="font-semibold">{product.name}</span>
                <span className="tabular-nums">{formatPrice(product.price)}</span>
              </span>
            </Link>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
