"use client";

import clsx from "clsx";
import { Minus, Plus, Star } from "lucide-react";
import Link from "next/link";
import { useId, type ComponentProps, type ReactNode } from "react";
import { formatCount, formatPrice } from "@/lib/format";

const variants = {
  primary: "bg-ink text-paper hover:bg-ink-3 active:bg-ink",
  ai: "bg-violet text-surface hover:bg-violet-deep",
  outline: "border border-ink/25 text-ink hover:border-ink hover:bg-ink/4",
  paper: "bg-paper text-ink hover:bg-surface",
  ghostDark: "border border-paper/25 text-paper hover:border-paper hover:bg-paper/8",
  quiet: "text-ink hover:bg-ink/6",
} as const;
const sizes = { md: "min-h-11 px-5 text-[0.95rem]", lg: "min-h-13 px-7 text-base", sm: "min-h-9 px-3.5 text-sm" } as const;

const buttonClass = (variant: keyof typeof variants, size: keyof typeof sizes, className?: string) =>
  clsx(
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-200 ease-out active:scale-[0.98] focus-visible:rounded-full disabled:opacity-55",
    variants[variant], sizes[size], className,
  );

type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes };

export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: Look & ComponentProps<"button">) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function LinkButton({ variant = "primary", size = "md", className, ...props }: Look & ComponentProps<typeof Link>) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function IconButton({ label, className, children, ...props }: { label: string } & ComponentProps<"button">) {
  return (
    <button type="button" aria-label={label} title={label} className={clsx("relative inline-grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:bg-ink/7 focus-visible:rounded-full", className)} {...props}>
      {children}
    </button>
  );
}

export function Price({ value, original, className, dark }: { value: number; original?: number; className?: string; dark?: boolean }) {
  return (
    <span className={clsx("inline-flex flex-wrap items-baseline gap-x-2 tabular-nums", className)}>
      <span className="font-semibold">{formatPrice(value)}</span>
      {original ? (
        <s className={clsx("text-[0.85em]", dark ? "text-muted-dark" : "text-muted")}>
          <span className="sr-only">Original price </span>
          {formatPrice(original)}
        </s>
      ) : null}
    </span>
  );
}

export function Rating({ value, count, className }: { value: number; count?: number; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-1 text-sm text-muted tabular-nums", className)}>
      <Star className="size-3.5 fill-ink text-ink" aria-hidden="true" />
      <span className="font-semibold text-ink"><span className="sr-only">Rated </span>{value}</span>
      {count !== undefined && <span>({formatCount(count)}<span className="sr-only"> reviews</span>)</span>}
    </span>
  );
}

export function Stepper({ value, onChange, max = 10, min = 1, label, compact }: { value: number; onChange: (n: number) => void; max?: number; min?: number; label: string; compact?: boolean }) {
  const button = clsx("grid place-items-center rounded-full transition-colors hover:bg-ink/8 focus-visible:rounded-full disabled:opacity-35", compact ? "size-9" : "size-11");
  return (
    <div role="group" aria-label={label} className={clsx("inline-flex items-center rounded-full border border-rule-strong bg-surface", compact ? "p-0" : "p-0.5")}>
      <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease quantity"><Minus className="size-4" /></button>
      <span className="min-w-7 text-center font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity"><Plus className="size-4" /></button>
    </div>
  );
}

export function Field({ label, error, hint, className, children, ...props }: { label: string; error?: string; hint?: string; className?: string; children?: ReactNode } & ComponentProps<"input">) {
  const id = useId();
  const describedBy = error || hint ? `${id}-note` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      {children ?? <input id={id} className="field" aria-invalid={Boolean(error)} aria-describedby={describedBy} {...props} />}
      <p id={describedBy} className={clsx("mt-1 min-h-5 text-sm", error ? "text-danger" : "text-muted")}>{error ?? hint}</p>
    </div>
  );
}

export function Chip({ active, className, ...props }: { active?: boolean } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={clsx("inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-[0.95rem] font-medium transition-colors duration-200 focus-visible:rounded-full", active ? "border-ink bg-ink text-paper" : "border-rule-strong text-ink hover:border-ink", className)}
      {...props}
    />
  );
}

export function EmptyState({ title, text, children, icon }: { title: string; text: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      {icon && <div className="mb-6 text-violet-deep [&_svg]:size-9">{icon}</div>}
      <h2 className="text-title">{title}</h2>
      <p className="mt-3 max-w-md text-muted">{text}</p>
      {children && <div className="mt-7 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={clsx("relative overflow-hidden rounded-card bg-ink/6", className)}>
      <div className="absolute inset-0 animate-shimmer bg-linear-to-r from-transparent via-surface/60 to-transparent" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div role="status" className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
      <span className="sr-only">Loading products</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-4/5" />
          <Skeleton className="mt-4 h-5 w-2/3 rounded-md" />
          <Skeleton className="mt-2 h-4 w-1/3 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function PageHeader({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <header className="wrap pt-10 pb-8 md:pt-16 md:pb-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-page">{title}</h1>
          {text && <p className="mt-4 max-w-xl text-lg text-muted">{text}</p>}
        </div>
        {children}
      </div>
    </header>
  );
}
