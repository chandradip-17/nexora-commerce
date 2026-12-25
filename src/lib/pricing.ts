import { getProduct } from "./catalog.ts";
import type { CartLine, DeliveryMethod, Totals } from "./types.ts";

export const FREE_SHIPPING_THRESHOLD = 2999;
export const SHIPPING_RATES: Record<DeliveryMethod, number> = { standard: 149, express: 299 };
export const MAX_PER_LINE = 10;

export interface Discount {
  code: string;
  label: string;
  /** Returns the amount off, or a message saying what is still needed. */
  apply: (subtotal: number, distinctItems: number) => { amount: number } | { error: string };
}

export const discounts: Discount[] = [
  {
    code: "NEXORA10",
    label: "10% off orders over ₹2,000",
    apply: (s) => (s >= 2000 ? { amount: Math.round(s * 0.1) } : { error: "NEXORA10 needs a bag of ₹2,000 or more." }),
  },
  {
    code: "SETUP12",
    label: "12% off three or more different items",
    apply: (s, n) => (n >= 3 ? { amount: Math.round(s * 0.12) } : { error: "SETUP12 needs three or more different items." }),
  },
  {
    code: "WELCOME500",
    label: "₹500 off orders over ₹5,000",
    apply: (s) => (s >= 5000 ? { amount: 500 } : { error: "WELCOME500 needs a bag of ₹5,000 or more." }),
  },
];

export const findDiscount = (code?: string | null) =>
  code ? discounts.find((d) => d.code === code.trim().toUpperCase()) : undefined;

export function subtotalOf(lines: readonly CartLine[]) {
  return lines.reduce((sum, l) => sum + (getProduct(l.productId)?.price ?? 0) * l.quantity, 0);
}

export function checkDiscount(lines: readonly CartLine[], code?: string | null): { amount: number; error?: string } {
  if (!code) return { amount: 0 };
  const discount = findDiscount(code);
  if (!discount) return { amount: 0, error: `We do not recognise the code ${code.trim().toUpperCase()}.` };
  const result = discount.apply(subtotalOf(lines), new Set(lines.map((l) => l.productId)).size);
  return "error" in result ? { amount: 0, error: result.error } : result;
}

/** The only place totals are calculated. The browser and the order API both call it. */
export function calculateTotals(lines: readonly CartLine[], code?: string | null, delivery: DeliveryMethod = "standard"): Totals {
  const subtotal = subtotalOf(lines);
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);
  const discount = checkDiscount(lines, code).amount;
  const freeStandard = subtotal - discount >= FREE_SHIPPING_THRESHOLD;
  const shipping = itemCount === 0 ? 0 : delivery === "standard" && freeStandard ? 0 : SHIPPING_RATES[delivery];
  return { subtotal, discount, shipping, total: subtotal - discount + shipping, itemCount };
}

/** Business days, skipping Sundays. */
export function estimateDelivery(from: Date, delivery: DeliveryMethod): Date {
  const date = new Date(from);
  let days = delivery === "express" ? 2 : 5;
  while (days > 0) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0) days -= 1;
  }
  return date;
}
