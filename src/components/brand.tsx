import clsx from "clsx";

/** Two uprights and the violet stroke that connects them. */
export function Symbol({ className, tone = "ink" }: { className?: string; tone?: "ink" | "paper" }) {
  return (
    <svg viewBox="0 0 32 32" className={clsx("size-7 shrink-0", className)} aria-hidden="true">
      <g fill="none" strokeWidth="5.4" strokeLinecap="round">
        <path d="M6 26V9.5M26 6v16.5" stroke={tone === "ink" ? "var(--color-ink)" : "var(--color-paper)"} />
        <path d="M6 6.4 26 25.6" stroke="var(--color-violet)" />
      </g>
    </svg>
  );
}

export function Wordmark({ tone = "ink", className }: { tone?: "ink" | "paper"; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5 font-display text-[1.3rem] leading-none font-bold tracking-[-0.03em]", tone === "paper" && "text-paper", className)}>
      <Symbol tone={tone} />
      <span className="max-[359px]:sr-only">NEXORA</span>
    </span>
  );
}

/** Marks anything the assistant can do. */
export function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={clsx("size-4 shrink-0", className)} fill="currentColor" aria-hidden="true">
      <path d="M10 1.2c.5 4.9 3.4 7.8 8.3 8.3v1c-4.9.5-7.8 3.4-8.3 8.3H9C8.5 13.9 5.6 11 .7 10.5v-1C5.6 9 8.5 6.1 9 1.2h1Z" />
    </svg>
  );
}
