import "server-only";

const hits = new Map<string, number[]>();

/**
 * Small sliding-window limiter kept in memory. It protects a single server
 * process; use a shared store such as Redis when running several.
 */
export function allow(request: Request, bucket: string, limit: number, windowMs = 60_000): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) return false;
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - (v.at(-1) ?? 0) > windowMs) hits.delete(k);
  return true;
}
