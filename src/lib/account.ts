import type { CartLine, Order, Preferences } from "./types.ts";

/** The part of the store that follows a shopper between devices. */
export interface SavedState {
  cart: CartLine[];
  code: string | null;
  wishlist: string[];
  preferences: Preferences;
}

export interface Account {
  configured: boolean;
  user: { id: string; name: string; email: string } | null;
  state?: SavedState | null;
  orders?: Order[];
}

/** Used once, at sign-in: keeps what the browser collected and what the account already had. */
export function mergeState(here: SavedState, account: SavedState | null | undefined): SavedState {
  if (!account) return here;
  const same = (a: CartLine, b: CartLine) => a.productId === b.productId && a.color === b.color;
  const p = here.preferences;
  const chosen = p.aesthetics.length + p.interests.length + p.budget > 0;
  return {
    cart: [
      ...account.cart.map((l) => ({ ...l, quantity: Math.max(l.quantity, here.cart.find((h) => same(h, l))?.quantity ?? 0) })),
      ...here.cart.filter((h) => !account.cart.some((l) => same(h, l))),
    ],
    code: here.code ?? account.code,
    wishlist: [...new Set([...here.wishlist, ...account.wishlist])],
    preferences: chosen ? p : { ...p, ...account.preferences },
  };
}

/** Orders the account knows about, plus any that could only be kept in this browser. */
export function mergeOrders(here: Order[], account: Order[]): Order[] {
  const extra = here.filter((o) => o.deviceOnly && !account.some((a) => a.id === o.id));
  return [...extra, ...account].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
