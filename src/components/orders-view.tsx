"use client";

import { Check, Package } from "lucide-react";
import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import { formatDate, formatPrice, plural } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";
import { TotalsList } from "./cart-parts";
import { Thumb } from "./product-image";
import { Button, EmptyState, LinkButton, PageHeader, Skeleton } from "./ui";

const PAYMENT = { upi: "UPI", card: "Card", cod: "Cash on delivery" } as const;

function Loading() {
  return <div role="status" className="wrap py-16"><span className="sr-only">Loading</span><Skeleton className="h-16 w-72" /><Skeleton className="mt-10 h-80" /></div>;
}

function useReorder() {
  const { addMany, set } = useStore.getState();
  return (order: Order) => { addMany(order.lines.map((l) => ({ productId: l.productId, color: l.color }))); set({ cartOpen: true }); };
}

export function OrdersView() {
  const orders = useStore((s) => s.orders);
  const hydrated = useStore((s) => s.hydrated);
  const reorder = useReorder();
  if (!hydrated) return <Loading />;
  if (!orders.length) return <EmptyState icon={<Package />} title="No orders yet" text="Place a demo order and it will be kept here, with everything you chose."><LinkButton href="/shop">Explore the collection</LinkButton><LinkButton href="/demo" variant="outline">Try the demo</LinkButton></EmptyState>;
  return (
    <>
      <PageHeader title="Your orders" text={`${plural(orders.length, "demo order")}. Nothing here was charged or shipped.`} />
      <ul className="wrap pb-24">
        {orders.map((o) => (
          <li key={o.id} className="grid gap-x-10 gap-y-5 border-t border-rule py-8 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-center">
            <div>
              <h2 className="text-title"><Link href={`/order/${o.id}`} className="underline-offset-4 hover:underline">{o.id}</Link></h2>
              <p className="mt-1.5 text-muted">Placed {formatDate(o.createdAt)}, {plural(o.totals.itemCount, "item")}, <span className="font-semibold text-ink tabular-nums">{formatPrice(o.totals.total)}</span></p>
            </div>
            <div className="flex -space-x-3">{o.lines.slice(0, 5).map((l) => { const p = getProduct(l.productId); return p ? <Thumb key={l.productId + l.color} product={p} color={l.color} className="h-20 w-16 ring-3 ring-paper" /> : null; })}</div>
            <div className="flex gap-2"><LinkButton href={`/order/${o.id}`} variant="outline">View order</LinkButton><Button variant="quiet" onClick={() => reorder(o)}>Buy again</Button></div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function OrderView({ id }: { id: string }) {
  const order = useStore((s) => s.orders.find((o) => o.id === id));
  const hydrated = useStore((s) => s.hydrated);
  const reorder = useReorder();
  if (!hydrated) return <Loading />;
  if (!order) return <EmptyState icon={<Package />} title="We cannot find that order here" text="Demo orders are kept in the browser that placed them, or in your account if you were signed in."><LinkButton href="/orders">Your orders</LinkButton></EmptyState>;
  const s = order.shipping;
  return (
    <div className="wrap pt-12 pb-24 md:pt-20">
      <div className="grid size-14 place-items-center rounded-full bg-ink text-paper"><Check className="size-6" /></div>
      <h1 className="mt-7 text-page">Thank you, {s.fullName.split(" ")[0]}.</h1>
      <p className="mt-5 max-w-xl text-lg">Your order <strong className="tabular-nums">{order.id}</strong> is confirmed and would arrive by <strong>{formatDate(order.estimatedDelivery)}</strong>.</p>
      <p className="mt-5 inline-block rounded-field bg-lavender px-4 py-3 text-violet-deep">This is a demo order. Nothing was charged and nothing will ship.</p>
      {order.deviceOnly && <p className="mt-3 max-w-xl text-muted">We could not reach our records just now, so this order is kept in this browser only.</p>}
      <div className="mt-14 grid items-start gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-20">
        <ul className="border-t border-rule">
          {order.lines.map((l) => {
            const p = getProduct(l.productId);
            return (
              <li key={l.productId + l.color} className="flex items-center gap-5 border-b border-rule py-5">
                {p && <Thumb product={p} color={l.color} className="h-28 w-23" size="110px" />}
                <div className="flex-1"><Link href={`/product/${l.productId}`} className="text-lg font-semibold underline-offset-4 hover:underline">{l.name}</Link><p className="text-muted">{p?.colors.find((c) => c.image === l.color)?.name}, quantity {l.quantity}</p></div>
                <p className="font-semibold tabular-nums">{formatPrice(l.unitPrice * l.quantity)}</p>
              </li>
            );
          })}
        </ul>
        <aside aria-label="Order details" className="space-y-7 rounded-card bg-surface p-6 md:p-8">
          <TotalsList totals={order.totals} code={order.code} />
          <div><h2 className="font-sans font-semibold">Delivering to</h2><address className="mt-1.5 text-muted not-italic">{s.fullName}<br />{s.address}<br />{s.city}, {s.state} {s.pincode}</address></div>
          <div><h2 className="font-sans font-semibold">Payment</h2><p className="mt-1.5 text-muted">{PAYMENT[order.payment]}, simulated</p></div>
          <div className="flex flex-wrap gap-2.5"><LinkButton href="/shop">Keep exploring</LinkButton><Button variant="outline" onClick={() => reorder(order)}>Buy again</Button></div>
        </aside>
      </div>
    </div>
  );
}
