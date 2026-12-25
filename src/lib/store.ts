"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getProduct } from "./catalog.ts";
import { checkDiscount, MAX_PER_LINE } from "./pricing.ts";
import type { AssistantReply, AssistantState } from "./assistant/types.ts";
import type { SavedState } from "./account.ts";
import type { CartLine, Order, Preferences } from "./types.ts";

export interface User {
  id: string;
  name: string;
  email: string;
  /** local: this browser only. account: signed in with the server. */
  source: "local" | "account";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  reply?: AssistantReply;
  error?: boolean;
}

export const emptyPreferences: Preferences = { aesthetics: [], interests: [], budget: 0 };

interface Saved {
  cart: CartLine[];
  code: string | null;
  wishlist: string[];
  compare: string[];
  viewed: string[];
  searches: string[];
  preferences: Preferences;
  orders: Order[];
  user: User | null;
  tour: number | null;
  /** Changes the account has not received yet. */
  unsaved: boolean;
}

const initial: Saved = {
  cart: [], code: null, wishlist: [], compare: [], viewed: [], searches: [],
  preferences: emptyPreferences, orders: [], user: null, tour: null, unsaved: false,
};

interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}

interface Session {
  hydrated: boolean;
  /** Which kind of account this server offers, once it has told us. */
  accounts: "unknown" | "local" | "database";
  cartOpen: boolean;
  searchOpen: boolean;
  assistantOpen: boolean;
  /** A prompt waiting to be sent as soon as the assistant opens. */
  assistantPrompt: string | null;
  searchSeed: string;
  quickView: string | null;
  chat: ChatMessage[];
  chatState: AssistantState;
  toasts: Toast[];
}

interface Actions {
  addToCart: (productId: string, color?: string, quantity?: number, options?: { silent?: boolean }) => boolean;
  addMany: (items: { productId: string; color?: string }[], code?: string) => void;
  setQuantity: (productId: string, color: string, quantity: number) => void;
  removeLine: (productId: string, color: string) => void;
  applyCode: (code: string) => string | null;
  clearCode: () => void;
  clearCart: () => void;
  toggleWishlist: (id: string) => void;
  toggleCompare: (id: string) => void;
  setCompare: (ids: string[]) => void;
  view: (id: string) => void;
  rememberSearch: (query: string) => void;
  clearSearches: () => void;
  setPreferences: (preferences: Preferences) => void;
  addOrder: (order: Order) => void;
  setUser: (user: User | null) => void;
  setTour: (step: number | null) => void;
  toast: (text: string, action?: Toast["action"]) => void;
  dismissToast: (id: number) => void;
  openAssistant: (prompt?: string) => void;
  openSearch: (seed?: string) => void;
  set: (partial: Partial<Session & Saved>) => void;
  resetDemo: () => void;
  /** Clears everything personal, for when someone signs out. */
  forgetShopper: () => void;
  known: (state: SavedState) => SavedState;
}

export type Store = Saved & Session & Actions;

const colorOf = (id: string, color?: string) => {
  const product = getProduct(id);
  return product?.colors.find((c) => c.image === color)?.image ?? product?.colors[0].image ?? "";
};

/** Drops anything the catalog no longer sells. */
const knownState = (s: SavedState): SavedState => ({
  cart: (s.cart ?? []).filter((l) => getProduct(l.productId)?.colors.some((c) => c.image === l.color)),
  code: s.code ?? null,
  wishlist: (s.wishlist ?? []).filter(getProduct),
  preferences: { ...emptyPreferences, ...s.preferences },
});

let toastId = 0;

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...initial,
      hydrated: false,
      accounts: "unknown",
      cartOpen: false,
      searchOpen: false,
      assistantOpen: false,
      assistantPrompt: null,
      searchSeed: "",
      quickView: null,
      chat: [],
      chatState: { lastIds: [] },
      toasts: [],

      addToCart: (productId, color, quantity = 1, options) => {
        const product = getProduct(productId);
        if (!product || product.stock === 0) {
          get().toast("That one is out of stock right now.");
          return false;
        }
        const image = colorOf(productId, color);
        const cart = [...get().cart];
        const held = cart.filter((l) => l.productId === productId).reduce((n, l) => n + l.quantity, 0);
        const index = cart.findIndex((l) => l.productId === productId && l.color === image);
        const inLine = index >= 0 ? cart[index].quantity : 0;
        const room = Math.min(product.stock - held, MAX_PER_LINE - inLine);
        if (room <= 0) {
          get().toast(`You have all the ${product.name} we can send in one order.`);
          return false;
        }
        const added = Math.min(quantity, room);
        if (index >= 0) cart[index] = { ...cart[index], quantity: inLine + added };
        else cart.push({ productId, color: image, quantity: added });
        set({ cart });
        if (!options?.silent) get().toast(`${product.name} is in your bag`, { label: "View bag", run: () => set({ cartOpen: true, assistantOpen: false, quickView: null }) });
        return true;
      },
      addMany: (items, code) => {
        const count = items.filter((i) => get().addToCart(i.productId, i.color, 1, { silent: true })).length;
        if (code && !checkDiscount(get().cart, code).error) set({ code });
        if (count) get().toast(`${count} ${count === 1 ? "piece" : "pieces"} added to your bag`, { label: "View bag", run: () => set({ cartOpen: true, assistantOpen: false }) });
      },
      setQuantity: (productId, color, quantity) => {
        if (quantity < 1) return get().removeLine(productId, color);
        const others = get().cart.filter((l) => l.productId === productId && l.color !== color).reduce((n, l) => n + l.quantity, 0);
        const cap = Math.min(MAX_PER_LINE, (getProduct(productId)?.stock ?? 0) - others);
        if (quantity > cap) get().toast(`${cap} is the most we can send in one order.`);
        set({ cart: get().cart.map((l) => (l.productId === productId && l.color === color ? { ...l, quantity: Math.max(1, Math.min(quantity, cap)) } : l)) });
      },
      removeLine: (productId, color) => {
        const before = get().cart;
        const line = before.find((l) => l.productId === productId && l.color === color);
        set({ cart: before.filter((l) => l !== line) });
        if (line) get().toast(`${getProduct(productId)?.name} removed`, { label: "Undo", run: () => set({ cart: before }) });
      },
      applyCode: (code) => {
        const result = checkDiscount(get().cart, code);
        if (result.error) return result.error;
        set({ code: code.trim().toUpperCase() });
        return null;
      },
      clearCode: () => set({ code: null }),
      clearCart: () => set({ cart: [], code: null }),

      toggleWishlist: (id) => {
        const { wishlist } = get();
        const saved = wishlist.includes(id);
        set({ wishlist: saved ? wishlist.filter((x) => x !== id) : [id, ...wishlist] });
        get().toast(`${getProduct(id)?.name} ${saved ? "removed from" : "saved to"} your wishlist`);
      },
      toggleCompare: (id) => {
        const { compare } = get();
        if (compare.includes(id)) return set({ compare: compare.filter((x) => x !== id) });
        if (compare.length >= 3) return get().toast("Compare holds three products. Remove one to add another.");
        set({ compare: [...compare, id] });
      },
      setCompare: (ids) => set({ compare: ids.filter(getProduct).slice(0, 3) }),
      view: (id) => set({ viewed: [id, ...get().viewed.filter((x) => x !== id)].slice(0, 12) }),
      rememberSearch: (query) => {
        const q = query.trim();
        if (q.length > 1) set({ searches: [q, ...get().searches.filter((s) => s.toLowerCase() !== q.toLowerCase())].slice(0, 6) });
      },
      clearSearches: () => set({ searches: [] }),
      setPreferences: (preferences) => set({ preferences }),
      addOrder: (order) => set({ orders: [order, ...get().orders.filter((o) => o.id !== order.id)] }),
      setUser: (user) => set({ user }),
      setTour: (tour) => set({ tour }),

      toast: (text, action) => {
        const id = ++toastId;
        set({ toasts: [{ id, text, action }] });
      },
      dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
      openAssistant: (prompt) => set({ assistantOpen: true, searchOpen: false, cartOpen: false, quickView: null, assistantPrompt: prompt ?? null }),
      openSearch: (seed = "") => set({ searchOpen: true, searchSeed: seed, assistantOpen: false, cartOpen: false }),
      set: (partial) => set(partial),
      known: knownState,
      forgetShopper: () => set({ ...initial, tour: get().tour, chat: [], chatState: { lastIds: [] }, cartOpen: false, quickView: null }),
      resetDemo: () =>
        set({
          ...initial,
          wishlist: ["amphora-vase", "slate-84"],
          viewed: ["halo-over-ear"],
          chat: [], chatState: { lastIds: [] }, cartOpen: false, searchOpen: false, assistantOpen: false, quickView: null, toasts: [],
        }),
    }),
    {
      name: "nexora",
      version: 1,
      storage: createJSONStorage(() => window.localStorage),
      skipHydration: true,
      partialize: ({ cart, code, wishlist, compare, viewed, searches, preferences, orders, user, tour, unsaved }) => ({ cart, code, wishlist, compare, viewed, searches, preferences, orders, user, tour, unsaved }),
      merge: (saved, current) => {
        const s = { ...current, ...(saved as Partial<Saved>) };
        return { ...s, ...knownState(s), compare: s.compare.filter(getProduct), viewed: s.viewed.filter(getProduct) };
    },
    },
  ),
);

export const cartCount = (s: Saved) => s.cart.reduce((n, l) => n + l.quantity, 0);
