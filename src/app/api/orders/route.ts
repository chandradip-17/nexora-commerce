import { randomInt } from "node:crypto";
import { getProduct } from "@/lib/catalog";
import { calculateTotals, checkDiscount, estimateDelivery } from "@/lib/pricing";
import { allow } from "@/lib/rate-limit";
import { currentUser, guestHash } from "@/lib/server/account";
import { databaseConfigured, db } from "@/lib/server/db";
import { fromOurPages } from "@/lib/server/http";
import type { Order } from "@/lib/types";
import { fieldErrors, orderSchema } from "@/lib/validation";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const orderId = () => `NXR-${Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

/**
 * Creates a demo order. Names, prices and totals are always recomputed from the
 * catalog here, so nothing the browser sends can change what an order costs.
 */
export async function POST(request: Request) {
  if (!fromOurPages(request)) return Response.json({ error: "That request did not come from NEXORA." }, { status: 403 });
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

  if (databaseConfigured()) {
    try {
      const sql = db();
      const user = await currentUser(sql);
      const guest = user ? null : await guestHash(request);
      const insert = sql`insert into orders (id, user_id, guest_hash, item_count, total, payload) values (${order.id}, ${user?.id ?? null}, ${guest}, ${order.totals.itemCount}, ${order.totals.total}, ${JSON.stringify(order)}::jsonb)`;
      // Storing the order and emptying the saved bag together keeps other devices from showing it twice.
      if (user) await sql.transaction([insert, sql`update shopper_state set cart = '[]'::jsonb, code = null, updated_at = now() where user_id = ${user.id}`]);
      else await insert;
    } catch (error) {
      // No money is involved, so a lost connection should not cost the shopper their order.
      console.error("[orders] kept in the browser only:", error instanceof Error ? error.message : "unknown error");
      order.deviceOnly = true;
    }
  }
  return Response.json({ order }, { status: 201 });
}
