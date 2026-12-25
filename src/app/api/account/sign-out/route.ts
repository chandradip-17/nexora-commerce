import { clearCookies, sessionHash } from "@/lib/server/account";
import { databaseConfigured, db } from "@/lib/server/db";
import { guarded, json } from "@/lib/server/http";

export const POST = guarded(async () => {
  const hash = await sessionHash();
  // Forget the browser first, so signing out works even when the database is unreachable.
  await clearCookies();
  if (hash && databaseConfigured()) {
    const sql = db();
    await sql`delete from sessions where token_hash = ${hash}`.catch((e: Error) => console.error("[account] session not removed:", e.message));
  }
  return json({ signedOut: true });
});
