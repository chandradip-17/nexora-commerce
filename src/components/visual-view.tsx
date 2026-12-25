"use client";

import clsx from "clsx";
import { ImageUp } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { describePalette, extractPalette, inspirationSamples, matchVisual, type VisualAttributes } from "@/lib/visual";
import type { Aesthetic } from "@/lib/types";
import { ProductCard, ProductGrid } from "./product-card";
import { SafeImage } from "./product-image";
import { Button, PageHeader, ProductGridSkeleton } from "./ui";

type Reading = VisualAttributes & { source: "sample" | "ai" | "colour" };
const NOTES = {
  sample: "Sample scene. Its description was written by hand for this demo.",
  ai: "Read by a vision model, with colours measured in your browser.",
  colour: "Demo mode: matched on colour and mood only. Your picture stayed in this browser.",
};

async function read(file: File): Promise<{ url: string; reading: Reading }> {
  const bitmap = await createImageBitmap(file);
  const draw = (edge: number) => {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d", { willReadFrequently: true })!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  };
  const small = draw(120);
  const palette = extractPalette(small.getContext("2d")!.getImageData(0, 0, small.width, small.height).data);
  const url = draw(1024).toDataURL("image/jpeg", 0.85);
  const base = describePalette(palette);
  try {
    // The picture is only sent once the server confirms a vision model is configured.
    const { mode } = await (await fetch("/api/assistant")).json();
    if (mode === "ai") {
      const res = await fetch("/api/visual-search", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mediaType: "image/jpeg", data: url.split(",")[1] }), signal: AbortSignal.timeout(45_000) });
      const seen = (await res.json()) as { mode?: string; summary?: string; aesthetics?: Aesthetic[]; subjects?: string[] };
      if (res.ok && seen.mode === "ai") return { url, reading: { palette, summary: seen.summary || base.summary, aesthetics: seen.aesthetics?.length ? seen.aesthetics : base.aesthetics, subjects: seen.subjects ?? [], source: "ai" } };
    }
  } catch { /* Offline or unavailable: the colour reading below still works. */ }
  return { url, reading: { ...base, source: "colour" } };
}

export function VisualView() {
  const params = useSearchParams();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [upload, setUpload] = useState<{ url: string; reading: Reading } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const sampleId = params.get("sample");
  const sample = inspirationSamples.find((s) => s.id === sampleId) ?? (upload ? undefined : inspirationSamples[0]);
  const current = upload ? { image: upload.url, alt: "Your picture", reading: upload.reading } : { image: sample!.image, alt: sample!.alt, reading: { ...sample!, source: "sample" as const } };
  const matches = useMemo(() => matchVisual(current.reading, 8), [current.reading]);

  async function take(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setError("Use a JPG, PNG or WebP picture.");
    if (file.size > 15_000_000) return setError("That file is over 15 MB. Try a smaller one.");
    setError("");
    setBusy(true);
    try { setUpload(await read(file)); } catch { setError("That picture could not be opened. Try another one."); }
    setBusy(false);
  }

  return (
    <>
      <PageHeader title="Start from a picture" text="A room, an outfit, a sunset. NEXORA reads its colours and mood, then finds what belongs." />
      <div className="wrap grid gap-8 pb-16 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
        <div className={clsx("relative aspect-4/3 overflow-hidden rounded-card bg-plate-mist", over && "ring-4 ring-violet")} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}>
          {upload
            // A data URL from this browser: nothing for the image optimiser to do.
            ? <img src={upload.url} alt="Your picture" className="absolute inset-0 size-full object-cover" />
            : <SafeImage key={current.image} src={current.image} alt={current.alt} sizes="(min-width: 1024px) 52vw, 94vw" priority />}
        </div>
        <div className="flex flex-col justify-between gap-8">
          <div aria-live="polite">
            <h2 className="text-title">{busy ? "Reading your picture" : current.reading.summary}</h2>
            <ul className="mt-6 flex h-16 overflow-hidden rounded-inner" aria-label="Colours in the picture">{current.reading.palette.map((c) => <li key={c.hex} title={c.hex} className="grow" style={{ backgroundColor: c.hex, flexGrow: 10 * Math.max(0.12, c.weight) }}><span className="sr-only">{c.hex}</span></li>)}</ul>
            <p className="mt-5 text-muted">{NOTES[current.reading.source]}</p>
          </div>
          <div>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label="Upload a picture" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
            <Button size="lg" disabled={busy} onClick={() => input.current?.click()}><ImageUp className="size-5" />{busy ? "Reading" : "Upload a picture"}</Button>
            <p className="mt-3 text-sm text-muted">Or drop one on the image. JPG, PNG or WebP.</p>
            {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
            <p className="mt-7 mb-3 font-semibold">Or try one of ours</p>
            <div className="flex flex-wrap gap-2.5">
              {inspirationSamples.map((s) => (
                <button key={s.id} type="button" aria-label={s.name} title={s.name} aria-pressed={!upload && s.id === sample?.id} onClick={() => { setUpload(null); setError(""); router.replace(`/visual-search?sample=${s.id}`, { scroll: false }); }} className={clsx("relative size-18 overflow-hidden rounded-inner ring-offset-2 ring-offset-paper focus-visible:rounded-inner", !upload && s.id === sample?.id && "ring-2 ring-ink")}><SafeImage src={s.image} alt="" sizes="72px" /></button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <section className="wrap pb-24" aria-labelledby="matches">
        <h2 id="matches" className="mb-10 text-section md:mb-14">What belongs in it</h2>
        {busy ? <ProductGridSkeleton /> : <ProductGrid>{matches.map((m) => <ProductCard key={`${current.image.slice(-40)}-${m.product.id}`} product={m.product} color={m.color} reason={m.reason} />)}</ProductGrid>}
      </section>
    </>
  );
}
