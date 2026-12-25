import { hashPassword, verifyPassword } from "@/lib/password";
import { loadAccount, startSession } from "@/lib/server/account";
import { db } from "@/lib/server/db";
import { guarded, json, withinLimit } from "@/lib/server/http";
import { fieldErrors, signUpSchema } from "@/lib/validation";

export const POST = guarded(async (request) => {
  const parsed = signUpSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Some details need another look.", fields: fieldErrors(parsed.error) }, 422);
  const { name, email, password } = parsed.data;
  const sql = db();
  if (!(await withinLimit(sql, request, "sign-up", 10, 60))) return json({ error: "Too many new accounts from here. Try again in an hour." }, 429);
  const [created] = await sql`insert into users (email, name, password_hash) values (${email}, ${name}, ${await hashPassword(password)}) on conflict (email) do nothing returning id, name, email`;
  let user = created;
  if (!user) {
    // If the first answer was lost on the way, trying again with the same details should just work.
    const [existing] = await sql`select id, name, email, password_hash from users where email = ${email}`;
    const mayTry = await withinLimit(sql, request, "sign-in-email", 10, 15, email);
    if (!existing || !mayTry || !(await verifyPassword(password, existing.password_hash))) return json({ error: "There is already an account with that email. Sign in instead." }, 409);
    user = existing;
  }
  await startSession(sql, request, user.id);
  return json(await loadAccount(sql, { id: user.id, name: user.name, email: user.email }), created ? 201 : 200);
});
