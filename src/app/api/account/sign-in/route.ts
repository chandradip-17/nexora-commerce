import { verifyPassword } from "@/lib/password";
import { loadAccount, startSession } from "@/lib/server/account";
import { db } from "@/lib/server/db";
import { guarded, json, withinLimit } from "@/lib/server/http";
import { signInSchema } from "@/lib/validation";

export const POST = guarded(async (request) => {
  const parsed = signInSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Enter your email and password." }, 422);
  const { email, password } = parsed.data;
  const sql = db();
  const allowed = await Promise.all([
    withinLimit(sql, request, "sign-in", 30, 15),
    withinLimit(sql, request, "sign-in-email", 10, 15, email),
  ]);
  if (allowed.includes(false)) return json({ error: "Too many tries. Wait 15 minutes and try again." }, 429);
  const [user] = await sql`select id, name, email, password_hash from users where email = ${email}`;
  if (!(await verifyPassword(password, user?.password_hash))) return json({ error: "That email and password do not match an account." }, 401);
  await startSession(sql, request, user.id);
  return json(await loadAccount(sql, { id: user.id, name: user.name, email: user.email }));
});
