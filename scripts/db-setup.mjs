// Creates the NEXORA tables in the database named by DATABASE_URL.
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { applyDatabaseDns } from "../src/lib/database-dns.ts";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is empty. Add it to .env.local, then run this again.");
  process.exit(1);
}
applyDatabaseDns();
const sql = neon(process.env.DATABASE_URL);
const statements = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8")
  .replace(/^\s*--.*$/gm, "")
  .split(/;\s*(?:\n|$)/)
  .map((s) => s.trim())
  .filter(Boolean);
try {
  await sql.transaction(statements.map((s) => sql.query(s)));
} catch (error) {
  console.error("Could not set up the database:", error.message);
  if (/fetch failed|ENOTFOUND|EREFUSED/.test(error.message)) console.error("If your internet provider blocks the address, add DATABASE_DNS=1.1.1.1 to .env.local and run this again.");
  process.exit(1);
}
const tables = await sql`select table_name from information_schema.tables where table_schema = 'public' order by 1`;
console.log("Database ready. Tables:", tables.map((t) => t.table_name).join(", "));
