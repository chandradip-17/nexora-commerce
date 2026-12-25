import { Resolver, type LookupAddress } from "node:dns";
import { Agent, request } from "node:https";
import type { LookupFunction } from "node:net";
import { neonConfig } from "@neondatabase/serverless";

type Init = { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal };

const CONNECT_MS = 2500;
const REMEMBER_MS = 60_000;

/**
 * Some home routers and internet providers refuse to look up Neon addresses.
 * Setting DATABASE_DNS (for example 1.1.1.1) makes only the database client ask
 * that DNS server instead. Certificates are still checked as usual. Leave it
 * unset on hosts such as Vercel, where this file changes nothing.
 */
export function applyDatabaseDns(server = process.env.DATABASE_DNS) {
  if (!server) return;
  const resolver = new Resolver({ timeout: 1000, tries: 3 });
  resolver.setServers(server.split(",").map((s) => s.trim()));
  const known = new Map<string, { addresses: string[]; until: number }>();
  let turn = 0;

  const lookup: LookupFunction = (hostname, options, callback) => {
    const answer = (addresses: string[]) => {
      // Each new connection starts from the next address, so a retry never repeats a bad one.
      const start = turn++ % addresses.length;
      const list = [...addresses.slice(start), ...addresses.slice(0, start)];
      if (options.all) callback(null, list.map((address): LookupAddress => ({ address, family: 4 })));
      else callback(null, list[0], 4);
    };
    const saved = known.get(hostname);
    if (saved && saved.until > Date.now()) return answer(saved.addresses);
    resolver.resolve4(hostname, (error, addresses) => {
      if (error) return saved ? answer(saved.addresses) : callback(error, "", 4);
      known.set(hostname, { addresses, until: Date.now() + REMEMBER_MS });
      answer(addresses);
    });
  };
  // Node gives each address only a moment by default, too short for a distant database.
  const agent = new Agent({ keepAlive: true, lookup, autoSelectFamily: false });

  const send = (url: string, init: Init, attemptsLeft: number) =>
    new Promise<Response>((resolve, reject) => {
      let connected = false;
      const req = request(url, { method: init.method, headers: init.headers, signal: init.signal, agent }, (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("error", reject);
        res.on("end", () => resolve(new Response(Buffer.concat(chunks), { status: res.statusCode, headers: { "content-type": String(res.headers["content-type"] ?? "application/json") } })));
      });
      const patience = setTimeout(() => { if (!connected) req.destroy(new Error("Connecting to the database took too long")); }, CONNECT_MS);
      req.on("socket", (socket) => {
        if (!socket.connecting) connected = true;
        else socket.once("secureConnect", () => { connected = true; });
      });
      req.on("close", () => clearTimeout(patience));
      req.on("error", (error) => {
        // Only repeated when nothing was sent, so no query can run twice.
        if (!connected && attemptsLeft > 0 && !init.signal?.aborted) send(url, init, attemptsLeft - 1).then(resolve, reject);
        else reject(error);
      });
      req.end(init.body);
    });

  neonConfig.fetchFunction = (url: string, init: Init) => send(url, init, 2);
}
