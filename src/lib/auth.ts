"use client";

import { mergeOrders, mergeState, type Account, type SavedState } from "./account.ts";
import { useStore } from "./store.ts";

/**
 * Two kinds of account behind one interface.
 * Database: real accounts on the server, used when DATABASE_URL is set.
 * Local: a convenience for demos that keeps a profile in this browser. It is
 * not secure sign-in, and the interface says so wherever it is used.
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

export type AuthResult = { ok: true } | { ok: false; error: string; fields?: Record<string, string> };

const OFFLINE = "We could not reach the server. Check your connection and try again.";
const store = useStore.getState;
const isAccount = () => store().user?.source === "account";
const slices = (s = store()): SavedState => ({ cart: s.cart, code: s.code, wishlist: s.wishlist, preferences: s.preferences });

/** Rises whenever the session or saved data changes, so late answers can be ignored. */
let version = 0;
let applying = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let saving: Promise<void> = Promise.resolve();
let lastCheck = 0;

/** Changes the store without treating the change as something the shopper did. */
function apply(change: () => void) {
  applying = true;
  try { change(); } finally { applying = false; }
}

async function call(path: string, method: string, body?: unknown): Promise<{ status: number; data: Account & { error?: string; fields?: Record<string, string> } }> {
  const res = await fetch(`/api/account${path}`, { method, cache: "no-store", headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20_000) });
  return { status: res.status, data: await res.json() };
}

/** Joins what this browser holds with a freshly signed-in account. */
function enter(account: Account) {
  version++;
  apply(() => useStore.setState({
    ...mergeState(slices(), account.state),
    user: { ...account.user!, source: "account" },
    // Anything the account does not have was placed before it existed, so keep it here.
    orders: mergeOrders(store().orders.map((o) => ({ ...o, deviceOnly: true as const })), account.orders ?? []),
    accounts: "database",
    unsaved: true,
  }));
  void save();
}

/** Removes one person's things from the browser once they are signed out. */
function forget() {
  version++;
  clearTimeout(timer);
  apply(() => store().forgetShopper());
}

/** Brings the browser in line with the server. Safe to call at any time. */
export async function refreshAccount() {
  const started = version;
  lastCheck = Date.now();
  const answer = await call("", "GET").catch(() => null);
  if (!answer || typeof answer.data.configured !== "boolean") return;
  const { status, data } = answer;
  store().set({ accounts: data.configured ? "database" : "local" });
  if (status !== 200 || started !== version) return;

  const { user, unsaved } = store();
  if (!data.user) {
    if (user?.source === "account") {
      forget();
      if (data.configured) store().toast("You have been signed out. Sign in to see your saved things.");
    } else if (data.configured && user) store().setUser(null);
    return;
  }
  if (user?.source === "account" && user.id === data.user.id) {
    if (unsaved) {
      apply(() => useStore.setState({ orders: mergeOrders(store().orders, data.orders ?? []) }));
      return save();
    }
    apply(() => useStore.setState({ ...(data.state ? useStore.getState().known(data.state) : {}), user: { ...data.user!, source: "account" }, orders: mergeOrders(store().orders, data.orders ?? []) }));
    return;
  }
  if (user?.source === "account") forget();
  enter(data);
}

/** Sends the bag, wishlist and preferences to the account, one save at a time. */
function save(): Promise<void> {
  clearTimeout(timer);
  saving = saving.then(async () => {
    const { user, unsaved } = store();
    if (user?.source !== "account" || !unsaved) return;
    const sent = slices();
    const res = await fetch("/api/account", { method: "PUT", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ userId: user.id, ...sent }) }).catch(() => null);
    if (res?.ok) {
      version++;
      const now = slices();
      const settled = (Object.keys(sent) as (keyof SavedState)[]).every((k) => now[k] === sent[k]);
      if (settled && store().user?.id === user.id) store().set({ unsaved: false });
    } else if (res?.status === 401 || res?.status === 409) {
      store().set({ unsaved: false });
      void refreshAccount();
    }
    // Anything else is a passing fault. The change stays marked and goes with the next save.
  });
  return saving;
}

/** Watches the store and keeps the account up to date. Returns a function that stops it. */
export function startAccountSync() {
  const stop = useStore.subscribe((s, prev) => {
    if (applying || s.user?.source !== "account" || prev.user?.id !== s.user.id) return;
    if (s.cart === prev.cart && s.code === prev.code && s.wishlist === prev.wishlist && s.preferences === prev.preferences) return;
    s.set({ unsaved: true });
    clearTimeout(timer);
    timer = setTimeout(save, 700);
  });
  const leaving = () => { if (store().unsaved) void save(); };
  const returning = () => {
    if (document.visibilityState === "hidden") return leaving();
    if (isAccount() && Date.now() - lastCheck > 20_000) void refreshAccount();
  };
  const online = () => { if (isAccount()) void refreshAccount(); };
  window.addEventListener("pagehide", leaving);
  document.addEventListener("visibilitychange", returning);
  window.addEventListener("online", online);
  return () => {
    stop();
    window.removeEventListener("pagehide", leaving);
    document.removeEventListener("visibilitychange", returning);
    window.removeEventListener("online", online);
  };
}

async function mode() {
  if (store().accounts === "unknown") await refreshAccount();
  return store().accounts;
}

async function enterWith(path: string, body: unknown): Promise<AuthResult> {
  try {
    const { status, data } = await call(path, "POST", body);
    if (status >= 400 || !data.user) return { ok: false, error: data.error ?? "That did not work. Try again.", fields: data.fields };
    enter(data);
    return { ok: true };
  } catch {
    return { ok: false, error: OFFLINE };
  }
}

export async function signUp(name: string, email: string, password: string): Promise<AuthResult> {
  const kind = await mode();
  if (kind === "unknown") return { ok: false, error: OFFLINE };
  if (kind === "database") return enterWith("/sign-up", { name, email, password });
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
  const kind = await mode();
  if (kind === "unknown") return { ok: false, error: OFFLINE };
  if (kind === "database") return enterWith("/sign-in", { email, password });
  try {
    const account = readAccounts().find((a) => a.email === email);
    if (!account || account.hash !== (await derive(password, account.salt))) return { ok: false, error: "That email and password do not match a demo account in this browser." };
    useStore.getState().setUser({ id: account.id, name: account.name, email, source: "local" });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Sign-in failed. Try again." };
  }
}

export async function signOut(): Promise<AuthResult> {
  if (!isAccount()) {
    store().setUser(null);
    return { ok: true };
  }
  await save();
  try {
    const { status } = await call("/sign-out", "POST");
    if (status !== 200) return { ok: false, error: "We could not sign you out. Try again." };
  } catch {
    return { ok: false, error: OFFLINE };
  }
  forget();
  return { ok: true };
}

/** Puts the store back to its demo starting point. A signed-in account is left as it was. */
export async function resetStore(): Promise<boolean> {
  if (isAccount()) {
    const result = await signOut();
    if (!result.ok) {
      store().toast(result.error);
      return false;
    }
  } else if (store().accounts === "database") void call("/sign-out", "POST").catch(() => null);
  version++;
  apply(() => store().resetDemo());
  return true;
}

export async function changePassword(current: string, password: string): Promise<AuthResult> {
  try {
    const { status, data } = await call("", "PATCH", { current, password });
    return status === 200 ? { ok: true } : { ok: false, error: data.error ?? "That did not work. Try again.", fields: data.fields };
  } catch {
    return { ok: false, error: OFFLINE };
  }
}

export async function deleteAccount(current: string): Promise<AuthResult> {
  try {
    const { status, data } = await call("", "DELETE", { current });
    if (status !== 200) return { ok: false, error: data.error ?? "That did not work. Try again.", fields: data.fields };
  } catch {
    return { ok: false, error: OFFLINE };
  }
  forget();
  return { ok: true };
}
