import "server-only";
import { neon } from "@neondatabase/serverless";
import { applyDatabaseDns } from "@/lib/database-dns";

applyDatabaseDns();

/** Without DATABASE_URL the store runs in local demo mode. */
export const databaseConfigured = () => Boolean(process.env.DATABASE_URL);

/**
 * Call once per request: everything run through the returned client shares one
 * nine second limit, so an unreachable database never leaves a shopper waiting.
 */
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  return neon(process.env.DATABASE_URL, { fetchOptions: { cache: "no-store", signal: AbortSignal.timeout(9000) } });
}
export type Db = ReturnType<typeof db>;
