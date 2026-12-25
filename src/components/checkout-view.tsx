"use client";

import clsx from "clsx";
import { ShoppingBag } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getProduct } from "@/lib/catalog";
import { formatDate, formatPrice } from "@/lib/format";
import { calculateTotals, estimateDelivery } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import type { DeliveryMethod, Order, PaymentMethod, ShippingDetails } from "@/lib/types";
import { fieldErrors, shippingSchema } from "@/lib/validation";
import { CodeForm, TotalsList, useTotals } from "./cart-parts";
import { Thumb } from "./product-image";
import { Button, EmptyState, Field, LinkButton, Skeleton } from "./ui";

const STATES = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];
const empty: ShippingDetails = { fullName: "", email: "", phone: "", address: "", city: "", state: "", pincode: "" };
export const sampleAddress: ShippingDetails = { fullName: "Asha Verma", email: "asha@example.com", phone: "9876543210", address: "12 Lake View Road, Indiranagar", city: "Bengaluru", state: "Karnataka", pincode: "560038" };
const payments: { id: PaymentMethod; name: string; text: string }[] = [
  { id: "upi", name: "UPI", text: "Simulated. No UPI request is sent." },
  { id: "card", name: "Card", text: "Simulated. We never ask for card details." },
  { id: "cod", name: "Cash on delivery", text: "Simulated. Nobody will come to collect." },
];

export function CheckoutView() {
  const router = useRouter();
  const sample = useSearchParams().get("sample") === "1";
  const { hydrated, user, addOrder, clearCart } = useStore();
  const [form, setForm] = useState<ShippingDetails>(sample ? sampleAddress : empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [delivery, setDelivery] = useState<DeliveryMethod>("standard");
  const [payment, setPayment] = useState<PaymentMethod>("upi");
  const [status, setStatus] = useState<{ sending: boolean; error?: string }>({ sending: false });
  const [placed, setPlaced] = useState(false);
  const [now] = useState(() => new Date());
  const [filledFor, setFilledFor] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const { cart, code, totals, codeError } = useTotals(delivery);

  if (user && filledFor !== user.id) {
    setFilledFor(user.id);
    setForm((f) => ({ ...f, fullName: f.fullName || user.name, email: f.email || user.email }));
  }
  useEffect(() => { router.prefetch("/orders"); }, [router]);

  if (!hydrated || placed) return <div role="status" className="wrap py-16"><span className="sr-only">Loading</span><Skeleton className="h-16 w-64" /><Skeleton className="mt-10 h-96" /></div>;
  if (!cart.length) return <EmptyState icon={<ShoppingBag />} title="There is nothing to check out" text="Your bag is empty. Add something first and this page will be ready for you."><LinkButton href="/shop">Explore the collection</LinkButton></EmptyState>;

  const check = (key: keyof ShippingDetails, value: string) => {
    const result = shippingSchema.shape[key].safeParse(value);
    setErrors((e) => { const next = { ...e }; if (result.success) delete next[key]; else next[key] = result.error.issues[0].message; return next; });
  };
  const bind = (key: keyof ShippingDetails) => ({
    name: key, value: form[key], error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setForm({ ...form, [key]: e.target.value }); if (errors[key]) check(key, e.target.value); },
    onBlur: () => form[key] && check(key, form[key]),
  });
  const focusFirst = (found: Record<string, string>) => requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(Object.keys(empty).filter((k) => found[k]).map((k) => `[name="${k}"]`)[0] ?? "[data-none]")?.focus());

  async function place(e: React.FormEvent) {
    e.preventDefault();
    if (status.sending) return;
    const parsed = shippingSchema.safeParse(form);
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      setStatus({ sending: false, error: "Some details need another look." });
      return focusFirst(found);
    }
    setErrors({});
    setStatus({ sending: true });
    try {
      const res = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines: cart, shipping: form, delivery, payment, code: code && !codeError ? code : undefined }), signal: AbortSignal.timeout(20_000) });
      const data = (await res.json()) as { order?: Order; error?: string; fields?: Record<string, string> };
      if (!res.ok || !data.order) {
        setErrors(data.fields ?? {});
        setStatus({ sending: false, error: data.error ?? "We could not place that order. Try again." });
        if (data.fields) focusFirst(data.fields);
        return;
      }
      setPlaced(true);
      addOrder(data.order);
      clearCart();
      router.push(`/order/${data.order.id}`);
    } catch {
      setStatus({ sending: false, error: "We could not reach the server. Your bag is safe, so try again in a moment." });
    }
  }

  const option = "flex cursor-pointer items-start gap-4 border-b border-rule py-4 last:border-b-0";
  const freeStandard = calculateTotals(cart, code, "standard").shipping === 0;
  return (
    <div className="wrap pt-10 pb-24 md:pt-14">
      <h1 className="text-page">Checkout</h1>
      <form ref={formRef} onSubmit={place} noValidate className="mt-10 grid items-start gap-14 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-20">
        <div className="space-y-14">
          <section aria-labelledby="where">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h2 id="where" className="text-title">Where should it go?</h2>
              <Button size="sm" variant="outline" onClick={() => { setForm(sampleAddress); setErrors({}); setStatus({ sending: false }); }}>Use a sample address</Button>
            </div>
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-6">
              <Field label="Full name" autoComplete="name" className="sm:col-span-6" {...bind("fullName")} />
              <Field label="Email" type="email" autoComplete="email" className="sm:col-span-3" {...bind("email")} />
              <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel-national" className="sm:col-span-3" {...bind("phone")} />
              <Field label="Address" autoComplete="street-address" className="sm:col-span-6" {...bind("address")} />
              <Field label="City" autoComplete="address-level2" className="sm:col-span-2" {...bind("city")} />
              <div className="sm:col-span-2">
                <label htmlFor="state" className="mb-1.5 block text-sm font-semibold">State</label>
                <select id="state" name="state" autoComplete="address-level1" className="field" value={form.state} aria-invalid={Boolean(errors.state)} aria-describedby="state-note" onChange={(e) => { setForm({ ...form, state: e.target.value }); check("state", e.target.value); }}>
                  <option value="">Choose</option>
                  {STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <p id="state-note" className="mt-1 min-h-5 text-sm text-danger">{errors.state}</p>
              </div>
              <Field label="PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" className="sm:col-span-2" {...bind("pincode")} />
            </div>
          </section>
          <fieldset>
            <legend className="font-display text-title font-semibold">How fast?</legend>
            <div className="mt-4 border-t border-rule">
              {([["standard", "Standard", freeStandard ? "Free" : formatPrice(149)], ["express", "Express", formatPrice(299)]] as const).map(([id, name, price]) => (
                <label key={id} className={option}>
                  <input type="radio" name="delivery" checked={delivery === id} onChange={() => setDelivery(id)} className="mt-1 size-4.5 accent-ink" />
                  <span className="flex-1"><span className="font-semibold">{name}</span><span className="block text-muted">Arrives by {formatDate(estimateDelivery(now, id))}</span></span>
                  <span className="font-semibold tabular-nums">{price}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-display text-title font-semibold">How would you pay?</legend>
            <p className="mt-3 rounded-field bg-lavender px-4 py-3 text-violet-deep">Demo payment. Choose any method; nothing is charged and no payment details are collected.</p>
            <div className="mt-3">
              {payments.map((p) => (
                <label key={p.id} className={option}>
                  <input type="radio" name="payment" checked={payment === p.id} onChange={() => setPayment(p.id)} className="mt-1 size-4.5 accent-ink" />
                  <span><span className="font-semibold">{p.name}</span><span className="block text-muted">{p.text}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <aside aria-label="Order summary" className="space-y-6 rounded-card bg-surface p-6 md:p-8 lg:sticky lg:top-24">
          <ul className="space-y-4">
            {cart.map((l) => {
              const p = getProduct(l.productId)!;
              return (
                <li key={`${l.productId}-${l.color}`} className="flex items-center gap-4">
                  <Thumb product={p} color={l.color} className="h-18 w-15" />
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{p.name}</span><span className="block text-sm text-muted">{p.colors.find((c) => c.image === l.color)?.name}{l.quantity > 1 && `, quantity ${l.quantity}`}</span></span>
                  <span className="tabular-nums">{formatPrice(p.price * l.quantity)}</span>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-rule pt-6"><CodeForm /></div>
          <div><TotalsList totals={totals} code={code} /></div>
          <Button type="submit" size="lg" className="w-full" disabled={status.sending}>{status.sending ? "Placing your order" : `Place demo order, ${formatPrice(totals.total)}`}</Button>
          <p role="alert" className={clsx("text-danger", !status.error && "hidden")}>{status.error}</p>
        </aside>
      </form>
    </div>
  );
}
