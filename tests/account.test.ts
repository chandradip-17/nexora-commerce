import assert from "node:assert/strict";
import test from "node:test";
import { mergeOrders, mergeState, type SavedState } from "../src/lib/account.ts";
import { hashPassword, verifyPassword } from "../src/lib/password.ts";
import type { Order } from "../src/lib/types.ts";
import { savedStateSchema, signUpSchema } from "../src/lib/validation.ts";

const none = { aesthetics: [], interests: [], budget: 0 };
const state = (s: Partial<SavedState>): SavedState => ({ cart: [], code: null, wishlist: [], preferences: none, ...s });
const order = (id: string, day: number, deviceOnly?: true) => ({ id, createdAt: `2026-12-0${day}T00:00:00.000Z`, deviceOnly }) as Order;

test("passwords are salted, verified and never stored in the clear", async () => {
  const [a, b] = await Promise.all([hashPassword("correct horse"), hashPassword("correct horse")]);
  assert.notEqual(a, b);
  assert.ok(!a.includes("correct"));
  assert.equal(await verifyPassword("correct horse", a), true);
  assert.equal(await verifyPassword("wrong horse", a), false);
  assert.equal(await verifyPassword("anything", undefined), false);
  assert.equal(await verifyPassword("anything", "scrypt$broken"), false);
});

test("signing in keeps what both sides hold", () => {
  const merged = mergeState(
    state({ cart: [{ productId: "a", color: "x", quantity: 3 }, { productId: "b", color: "x", quantity: 1 }], wishlist: ["1", "2"] }),
    state({ cart: [{ productId: "a", color: "x", quantity: 1 }, { productId: "c", color: "x", quantity: 2 }], wishlist: ["2", "3"], code: "NEXORA10", preferences: { aesthetics: ["warm"], interests: [], budget: 3000 } }),
  );
  assert.deepEqual(merged.cart.map((l) => [l.productId, l.quantity]), [["a", 3], ["c", 2], ["b", 1]]);
  assert.deepEqual(merged.wishlist, ["1", "2", "3"]);
  assert.equal(merged.code, "NEXORA10");
  assert.equal(merged.preferences.budget, 3000);
  const mine = state({ wishlist: ["1"] });
  assert.equal(mergeState(mine, null), mine);
});

test("orders kept only in the browser survive a refresh", () => {
  const list = mergeOrders([order("old", 1), order("kept", 3, true), order("same", 2, true)], [order("new", 4), order("same", 2)]);
  assert.deepEqual(list.map((o) => o.id), ["new", "kept", "same"]);
});

test("the server refuses state and sign-ups it does not recognise", () => {
  const userId = "3f1c1f0e-7a55-4f5e-9d0f-0c8f3a5b2e11";
  const good = { userId, ...state({ cart: [{ productId: "halo-over-ear", color: "black", quantity: 1 }], wishlist: ["slate-84"] }) };
  assert.equal(savedStateSchema.safeParse(good).success, true);
  assert.equal(savedStateSchema.safeParse({ ...good, wishlist: ["made-up"] }).success, false);
  assert.equal(savedStateSchema.safeParse({ ...good, cart: [{ productId: "halo-over-ear", color: "black", quantity: 9999 }] }).success, false);
  assert.equal(signUpSchema.parse({ name: " Asha ", email: " Asha@Example.COM ", password: "12345678" }).email, "asha@example.com");
  assert.equal(signUpSchema.safeParse({ name: "Asha", email: "asha@example.com", password: "short" }).success, false);
});
