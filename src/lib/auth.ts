"use client";

import { getSupabase, supabaseConfigured } from "./supabase/client.ts";
import { useStore, type User } from "./store.ts";
import type { Order } from "./types.ts";

/**
 * Two providers behind one interface.
 * Supabase: real accounts. Local: a convenience for demos that keeps a profile
 * in this browser. The local one is not secure authentication and the
 * interface says so wherever it is used.
 */
const LOCAL_KEY = "nexora-local-accounts";

interface LocalAccount { id: string; name: string; email: string; salt: string; hash: string }

const readAccounts = (): LocalAccount[] => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]");
  } catch {
    return [];
  }
};

const toHex = (buffer: ArrayBuffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function derive(password: string, salt: string) {
  // crypto.subtle needs https or localhost.
  if (!crypto.subtle) throw new Error("Demo sign-in needs localhost or an https address.");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return toHex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 120_000 }, key, 256));
}

export type AuthResult = { ok: true; notice?: string } | { ok: false; error: string };

export async function signUp(name: string, email: string, password: string): Promise<AuthResult> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
    if (error) return { ok: false, error: error.message };
    if (!data.session) return { ok: true, notice: "Check your inbox to confirm your email, then sign in." };
    await syncFromSupabase();
    return { ok: true };
  }
  const accounts = readAccounts();
  if (accounts.some((a) => a.email === email)) return { ok: false, error: "This browser already has a demo account with that email. Sign in instead." };
  try {
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
    const account = { id: `local-${salt.slice(0, 8)}`, name, email, salt, hash: await derive(password, salt) };
    localStorage.setItem(LOCAL_KEY, JSON.stringify([...accounts, account]));
    useStore.getState().setUser({ id: account.id, name, email, source: "local" });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "This browser blocked local storage." };
  }
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: "That email and password do not match an account." };
    await syncFromSupabase();
    return { ok: true };
  }
  try {
    const account = readAccounts().find((a) => a.email === email);
    if (!account || account.hash !== (await derive(password, account.salt))) return { ok: false, error: "That email and password do not match a demo account in this browser." };
    useStore.getState().setUser({ id: account.id, name: account.name, email, source: "local" });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Sign-in failed. Try again." };
  }
}

export async function signOut() {
  await getSupabase()?.auth.signOut();
  useStore.getState().setUser(null);
}

/** Loads the account's saved data and merges in anything added while signed out. */
export async function syncFromSupabase() {
  const supabase = getSupabase();
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    if (useStore.getState().user?.source === "supabase") useStore.getState().setUser(null);
    return;
  }
  const user: User = { id: data.user.id, email: data.user.email ?? "", name: (data.user.user_metadata?.name as string) || data.user.email?.split("@")[0] || "Shopper", source: "supabase" };
  const [saved, orders] = await Promise.all([
    supabase.from("shopper_state").select("wishlist,cart,preferences").eq("user_id", user.id).maybeSingle(),
    supabase.from("orders").select("payload").order("created_at", { ascending: false }).limit(50),
  ]);
  const s = useStore.getState();
  const row = saved.data;
  const hasPrefs = s.preferences.aesthetics.length + s.preferences.interests.length > 0;
  s.set({
    user,
    wishlist: [...new Set([...s.wishlist, ...((row?.wishlist as string[]) ?? [])])],
    cart: s.cart.length ? s.cart : ((row?.cart as typeof s.cart) ?? []),
    preferences: hasPrefs || !row?.preferences ? s.preferences : { ...s.preferences, ...row.preferences },
    orders: orders.data ? orders.data.map((o) => o.payload as Order) : s.orders,
  });
}

/** Saves wishlist, bag and preferences to the account a moment after they change. */
export function startSupabaseSync() {
  const supabase = getSupabase();
  if (!supabase || !supabaseConfigured) return () => {};
  let timer: ReturnType<typeof setTimeout>;
  return useStore.subscribe((s, prev) => {
    if (s.user?.source !== "supabase" || !prev.user) return;
    if (s.wishlist === prev.wishlist && s.cart === prev.cart && s.preferences === prev.preferences) return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const { user, wishlist, cart, preferences } = useStore.getState();
      if (!user) return;
      const { error } = await supabase.from("shopper_state").upsert({ user_id: user.id, wishlist, cart, preferences, updated_at: new Date().toISOString() });
      if (error) console.warn("Could not save your changes to your account:", error.message);
    }, 800);
  });
}
