import { randomInt } from "node:crypto";
import { getProduct } from "@/lib/catalog";
import { calculateTotals, checkDiscount, estimateDelivery } from "@/lib/pricing";
import { allow } from "@/lib/rate-limit";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";
import { fieldErrors, orderSchema } from "@/lib/validation";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const orderId = () => `NXR-${Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

/**
 * Creates a demo order. Names, prices and totals are always recomputed from the
 * catalog here, so nothing the browser sends can change what an order costs.
 */
export async function POST(request: Request) {
  if (!allow(request, "orders", 20)) return Response.json({ error: "Too many orders at once. Try again in a minute." }, { status: 429 });
  const parsed = orderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Some details need another look.", fields: fieldErrors(parsed.error) }, { status: 422 });

  const { lines, shipping, delivery, payment, code } = parsed.data;
  const wanted = new Map<string, number>();
  for (const l of lines) wanted.set(l.productId, (wanted.get(l.productId) ?? 0) + l.quantity);
  for (const [id, quantity] of wanted) {
    const product = getProduct(id)!;
    if (quantity > product.stock) return Response.json({ error: `Only ${product.stock} of ${product.name} left. Lower the quantity to continue.` }, { status: 409 });
  }
  const discount = checkDiscount(lines, code);
  if (discount.error) return Response.json({ error: discount.error }, { status: 422 });

  const now = new Date();
  const order: Order = {
    id: orderId(),
    createdAt: now.toISOString(),
    estimatedDelivery: estimateDelivery(now, delivery).toISOString(),
    lines: lines.map((l) => ({ ...l, name: getProduct(l.productId)!.name, unitPrice: getProduct(l.productId)!.price })),
    totals: calculateTotals(lines, code, delivery),
    code: code?.toUpperCase() || undefined,
    delivery, payment, shipping, demo: true,
  };

  const supabase = await createServerSupabase();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      const { error } = await supabase.from("orders").insert({ id: order.id, user_id: data.user.id, payload: order });
      if (error) {
        console.error("[orders] could not save to Supabase:", error.message);
        return Response.json({ error: "We could not save that order. Your bag is untouched, please try again." }, { status: 502 });
      }
    }
  }
  return Response.json({ order }, { status: 201 });
}
