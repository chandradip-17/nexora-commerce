import { clearCookies, currentUser, loadAccount, saveState, sessionHash } from "@/lib/server/account";
import { databaseConfigured, db } from "@/lib/server/db";
import { guarded, json, withinLimit } from "@/lib/server/http";
import { hashPassword, verifyPassword } from "@/lib/password";
import { deleteAccountSchema, fieldErrors, passwordChangeSchema, savedStateSchema } from "@/lib/validation";

const signedOut = () => json({ error: "You are signed out. Sign in to continue." }, 401);

export const GET = guarded(async () => {
  if (!databaseConfigured()) return json({ configured: false, user: null });
  if (!(await sessionHash())) return json({ configured: true, user: null });
  const sql = db();
  const user = await currentUser(sql);
  return json(user ? await loadAccount(sql, user) : { configured: true, user: null });
});

/** Saves the bag, wishlist and preferences. */
export const PUT = guarded(async (request) => {
  const parsed = savedStateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Those changes could not be read." }, 422);
  const sql = db();
  const user = await currentUser(sql);
  if (!user) return signedOut();
  // Another tab may have switched accounts since this one loaded.
  if (user.id !== parsed.data.userId) return json({ error: "This browser is signed in to another account." }, 409);
  await saveState(sql, user.id, parsed.data);
  return json({ saved: true });
});

async function checkPassword(request: Request, sql: ReturnType<typeof db>, userId: string, password: string) {
  if (!(await withinLimit(sql, request, "password-check", 10, 15, userId))) return json({ error: "Too many tries. Wait 15 minutes and try again." }, 429);
  const [row] = await sql`select password_hash from users where id = ${userId}`;
  if (await verifyPassword(password, row?.password_hash)) return null;
  return json({ error: "That is not your current password.", fields: { current: "That is not your current password." } }, 403);
}

/** Changes the password and signs out every other device. */
export const PATCH = guarded(async (request) => {
  const parsed = passwordChangeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Some details need another look.", fields: fieldErrors(parsed.error) }, 422);
  const sql = db();
  const user = await currentUser(sql);
  if (!user) return signedOut();
  const refused = await checkPassword(request, sql, user.id, parsed.data.current);
  if (refused) return refused;
  await sql.transaction([
    sql`update users set password_hash = ${await hashPassword(parsed.data.password)} where id = ${user.id}`,
    sql`delete from sessions where user_id = ${user.id} and token_hash <> ${await sessionHash()}`,
  ]);
  return json({ saved: true });
});

/** Removes the account with its sessions, saved items and orders. */
export const DELETE = guarded(async (request) => {
  const parsed = deleteAccountSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Enter your password.", fields: fieldErrors(parsed.error) }, 422);
  const sql = db();
  const user = await currentUser(sql);
  if (!user) return signedOut();
  const refused = await checkPassword(request, sql, user.id, parsed.data.current);
  if (refused) return refused;
  await sql`delete from users where id = ${user.id}`;
  await clearCookies();
  return json({ deleted: true });
});
