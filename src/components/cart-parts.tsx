"use client";

import clsx from "clsx";
import { Tag, X } from "lucide-react";
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { getProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { calculateTotals, checkDiscount, FREE_SHIPPING_THRESHOLD, MAX_PER_LINE } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import type { CartLine, DeliveryMethod, Totals } from "@/lib/types";
import { Thumb } from "./product-image";
import { Button, Stepper } from "./ui";

export function useTotals(delivery: DeliveryMethod = "standard") {
  const cart = useStore((s) => s.cart);
  const code = useStore((s) => s.code);
  return useMemo(() => ({ cart, code, totals: calculateTotals(cart, code, delivery), codeError: checkDiscount(cart, code).error }), [cart, code, delivery]);
}

export function CartRow({ line, large }: { line: CartLine; large?: boolean }) {
  const product = getProduct(line.productId);
  const { setQuantity, removeLine } = useStore.getState();
  if (!product) return null;
  const color = product.colors.find((c) => c.image === line.color)?.name;
  const href = `/product/${product.id}?color=${line.color}`;
  return (
    <li className={clsx("flex gap-4 border-b border-rule", large ? "py-6 md:gap-6" : "py-5")}>
      <Link href={href} tabIndex={-1} aria-hidden="true"><Thumb product={product} color={line.color} className={large ? "h-32 w-26 md:h-40 md:w-32" : "h-25 w-20"} size="160px" /></Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={href} className={clsx("font-semibold underline-offset-4 hover:underline", large && "md:text-lg")}>{product.name}</Link>
            <p className="text-sm text-muted">{color}</p>
          </div>
          <p className="shrink-0 font-semibold tabular-nums">{formatPrice(product.price * line.quantity)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <Stepper compact value={line.quantity} max={Math.min(MAX_PER_LINE, product.stock)} onChange={(n) => setQuantity(line.productId, line.color, n)} label={`Quantity of ${product.name}`} />
          <button type="button" onClick={() => removeLine(line.productId, line.color)} className="min-h-9 text-sm font-medium text-muted underline underline-offset-4 hover:text-ink">Remove<span className="sr-only"> {product.name}</span></button>
        </div>
      </div>
    </li>
  );
}

export function ShippingProgress({ totals }: { totals: Totals }) {
  const spend = totals.subtotal - totals.discount;
  const left = FREE_SHIPPING_THRESHOLD - spend;
  return (
    <div>
      <p className="text-[0.95rem]">{left > 0 ? <>Add <strong className="tabular-nums">{formatPrice(left)}</strong> more for free delivery</> : <strong>Your standard delivery is free</strong>}</p>
      <div role="progressbar" aria-label="Progress to free delivery" aria-valuemin={0} aria-valuemax={FREE_SHIPPING_THRESHOLD} aria-valuenow={Math.min(spend, FREE_SHIPPING_THRESHOLD)} className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full origin-left rounded-full bg-ink transition-transform duration-500 ease-out" style={{ transform: `scaleX(${Math.min(1, spend / FREE_SHIPPING_THRESHOLD)})` }} />
      </div>
    </div>
  );
}

export function CodeForm() {
  const { code, totals, codeError } = useTotals();
  const id = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { applyCode, clearCode } = useStore.getState();
  if (code) {
    return (
      <div>
        <div className="flex min-h-12 items-center gap-2.5 rounded-field bg-ink/5 pr-1 pl-4">
          <Tag className="size-4" aria-hidden="true" />
          <span className="font-semibold">{code}</span>
          <span className="ml-auto tabular-nums">{totals.discount ? `Saves ${formatPrice(totals.discount)}` : ""}</span>
          <button type="button" aria-label={`Remove code ${code}`} onClick={clearCode} className="grid size-10 place-items-center rounded-full hover:bg-ink/8 focus-visible:rounded-full"><X className="size-4" /></button>
        </div>
        {codeError && <p role="alert" className="mt-1.5 text-sm text-danger">{codeError}</p>}
      </div>
    );
  }
  const submit = () => {
    if (!value.trim()) return setError("Enter a code first.");
    const problem = applyCode(value);
    setError(problem);
    if (!problem) setValue("");
  };
  // Not a <form>: this also sits inside the checkout form.
  return (
    <div>
      <div className="flex gap-2">
        <label className="sr-only" htmlFor={id}>Discount code</label>
        <input id={id} className="field uppercase placeholder:normal-case" placeholder="Discount code" autoComplete="off" value={value} aria-invalid={Boolean(error)} aria-describedby={`${id}-note`} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }} onChange={(e) => { setValue(e.target.value); setError(null); }} />
        <Button onClick={submit} variant="outline" className="min-h-12">Apply</Button>
      </div>
      <p id={`${id}-note`} role={error ? "alert" : undefined} className={clsx("mt-1.5 text-sm", error ? "text-danger" : "text-muted")}>{error ?? "Try NEXORA10 on orders over ₹2,000."}</p>
    </div>
  );
}

export function TotalsList({ totals, code }: { totals: Totals; code?: string | null }) {
  return (
    <dl className="space-y-2 tabular-nums">
      <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatPrice(totals.subtotal)}</dd></div>
      {totals.discount > 0 && <div className="flex justify-between text-success"><dt>Discount {code}</dt><dd>−{formatPrice(totals.discount)}</dd></div>}
      <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{totals.shipping ? formatPrice(totals.shipping) : "Free"}</dd></div>
      <div className="flex items-baseline justify-between border-t border-rule pt-3 text-xl font-semibold"><dt>Total</dt><dd>{formatPrice(totals.total)}</dd></div>
    </dl>
  );
}
