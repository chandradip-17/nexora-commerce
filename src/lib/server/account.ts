import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { Account, SavedState } from "@/lib/account";
import type { Order } from "@/lib/types";
import type { Db } from "./db";
import { sha256 } from "./http";

const SESSION = "nexora_session";
const GUEST = "nexora_guest";
const DAYS = 30;

async function setCookie(request: Request, name: string, value: string) {
  const secure = (request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol).startsWith("https");
  (await cookies()).set(name, value, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: DAYS * 86_400 });
}

export async function clearCookies() {
  const jar = await cookies();
  jar.delete(SESSION);
  jar.delete(GUEST);
}

export async function sessionHash() {
  const token = (await cookies()).get(SESSION)?.value;
  return token ? sha256(token) : null;
}

export interface SessionUser { id: string; name: string; email: string }

export async function currentUser(sql: Db): Promise<SessionUser | null> {
  const hash = await sessionHash();
  if (!hash) return null;
  const [user] = await sql`select u.id, u.name, u.email from sessions s join users u on u.id = s.user_id where s.token_hash = ${hash} and s.expires_at > now()`;
  return (user as SessionUser) ?? null;
}

/** Signs the browser in and moves over any orders it placed as a guest. */
export async function startSession(sql: Db, request: Request, userId: string) {
  const token = randomBytes(32).toString("base64url");
  const old = await sessionHash();
  const guest = (await cookies()).get(GUEST)?.value;
  await sql.transaction([
    sql`delete from sessions where expires_at < now() or token_hash = ${old}`,
    sql`delete from rate_limits where resets_at < now()`,
    sql`insert into sessions (token_hash, user_id, expires_at) values (${sha256(token)}, ${userId}, now() + make_interval(days => ${DAYS}))`,
    sql`update orders set user_id = ${userId}, guest_hash = null where user_id is null and guest_hash = ${guest ? sha256(guest) : null}`,
  ]);
  await clearCookies();
  await setCookie(request, SESSION, token);
}

/** Identifies a guest browser so its orders can follow it into an account later. */
export async function guestHash(request: Request) {
  const token = (await cookies()).get(GUEST)?.value ?? randomBytes(32).toString("base64url");
  await setCookie(request, GUEST, token);
  return sha256(token);
}

export async function loadAccount(sql: Db, user: SessionUser): Promise<Account> {
  const [states, orders] = await sql.transaction([
    sql`select cart, code, wishlist, preferences from shopper_state where user_id = ${user.id}`,
    sql`select payload from orders where user_id = ${user.id} order by created_at desc limit 100`,
  ], { readOnly: true });
  return {
    configured: true,
    user,
    state: (states[0] as SavedState | undefined) ?? null,
    orders: orders.map((o) => o.payload as Order),
  };
}

export async function saveState(sql: Db, userId: string, s: SavedState) {
  await sql`
    insert into shopper_state (user_id, cart, code, wishlist, preferences)
    values (${userId}, ${JSON.stringify(s.cart)}::jsonb, ${s.code}, ${JSON.stringify(s.wishlist)}::jsonb, ${JSON.stringify(s.preferences)}::jsonb)
    on conflict (user_id) do update set cart = excluded.cart, code = excluded.code, wishlist = excluded.wishlist, preferences = excluded.preferences, updated_at = now()`;
}
