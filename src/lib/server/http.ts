import "server-only";
import { createHash } from "node:crypto";
import type { Db } from "./db";

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** Browsers state where a request came from. Other sites may not act on a shopper's session. */
export const fromOurPages = (request: Request) => ["same-origin", "none", null].includes(request.headers.get("sec-fetch-site"));

/** Turns database trouble into a clear answer instead of a crash. */
export function guarded(handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    if (request.method !== "GET" && !fromOurPages(request)) return json({ error: "That request did not come from NEXORA." }, 403);
    try {
      return await handler(request);
    } catch (error) {
      console.error("[account]", error instanceof Error ? error.message : "unknown error");
      return json({ configured: true, error: "We could not reach your account. Try again in a moment." }, 503);
    }
  };
}

const ipOf = (request: Request) => request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

/** Shared across every server instance, unlike the in-memory limiter. True means go ahead. */
export async function withinLimit(sql: Db, request: Request, name: string, limit: number, minutes: number, subject = "") {
  const key = sha256(`${name}:${subject || ipOf(request)}`);
  const [row] = await sql`
    insert into rate_limits as r (key, count, resets_at) values (${key}, 1, now() + make_interval(mins => ${minutes}))
    on conflict (key) do update set
      count = case when r.resets_at < now() then 1 else r.count + 1 end,
      resets_at = case when r.resets_at < now() then excluded.resets_at else r.resets_at end
    returning count`;
  return Number(row.count) <= limit;
}
