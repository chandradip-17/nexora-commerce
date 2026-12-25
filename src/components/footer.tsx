"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { categories } from "@/lib/catalog";
import { Wordmark } from "./brand";

const groups = [
  { title: "Shop", links: [...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name })), { href: "/shop", label: "Everything" }] },
  { title: "Discover", links: [{ href: "/assistant", label: "NEXORA AI" }, { href: "/visual-search", label: "Visual search" }, { href: "/bundles", label: "Smart bundles" }, { href: "/compare", label: "Compare" }, { href: "/profile", label: "Your style profile" }] },
  { title: "Support", links: [{ href: "/support#shipping", label: "Delivery" }, { href: "/support#returns", label: "Returns" }, { href: "/support#payment", label: "Payment" }, { href: "/support#discounts", label: "Discount codes" }, { href: "/orders", label: "Your orders" }] },
];

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ status: "idle" | "sending" | "done" | "error"; note?: string }>({ status: "idle" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email.trim())) return setState({ status: "error", note: "Enter an email like name@example.com." });
    setState({ status: "sending" });
    try {
      const res = await fetch("/api/newsletter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await res.json();
      if (!res.ok) return setState({ status: "error", note: data.error });
      setState({ status: "done", note: data.saved ? "You are on the list. This demo store keeps your address but does not send email yet." : "That address looks good. This demo store does not keep or send email, so nothing was saved." });
      setEmail("");
    } catch {
      setState({ status: "error", note: "We could not reach the server. Check your connection and try again." });
    }
  }

  return (
    <form onSubmit={submit} noValidate className="w-full max-w-md">
      <label htmlFor="newsletter" className="font-display text-title font-semibold">One good letter a month</label>
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <input id="newsletter" type="email" name="email" autoComplete="email" inputMode="email" placeholder="name@example.com" value={email} aria-invalid={state.status === "error"} aria-describedby="newsletter-note" onChange={(e) => { setEmail(e.target.value); if (state.status !== "idle") setState({ status: "idle" }); }} className="min-h-12 w-full rounded-full border border-paper/30 bg-transparent px-5 text-paper placeholder:text-muted-dark hover:border-paper/60 focus-visible:rounded-full" />
        <button type="submit" disabled={state.status === "sending"} className="min-h-12 shrink-0 rounded-full bg-paper px-6 font-semibold text-ink transition-colors hover:bg-surface focus-visible:rounded-full disabled:opacity-60">{state.status === "sending" ? "Joining" : "Join"}</button>
      </div>
      <p id="newsletter-note" role="status" className={`mt-3 min-h-12 text-[0.95rem] ${state.status === "error" ? "text-[#ffb4ab]" : "text-muted-dark"}`}>{state.note}</p>
    </form>
  );
}

export function Footer() {
  const pathname = usePathname();
  if (pathname === "/assistant") return null;
  return (
    <footer className="bg-ink text-paper">
      <div className="wrap py-16 md:py-24">
        <div className="grid gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <Wordmark tone="paper" />
            <p className="mt-5 mb-12 max-w-xs text-muted-dark">Discover. Personalize. Experience.</p>
            <Newsletter />
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {groups.map((g) => (
              <nav key={g.title} aria-label={g.title}>
                <h2 className="font-sans text-base font-semibold">{g.title}</h2>
                <ul className="mt-4">
                  {g.links.map((l) => <li key={l.href}><Link href={l.href} className="inline-block py-1.5 text-muted-dark underline-offset-4 transition-colors hover:text-paper hover:underline">{l.label}</Link></li>)}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-rule-dark pt-7 text-[0.95rem] text-muted-dark">
          <p className="max-w-2xl">NEXORA is a demonstration store. Products, prices, ratings and reviews are sample data, and no payment is ever taken.</p>
          <Link href="/demo" className="font-semibold text-paper underline underline-offset-4 hover:decoration-violet">Demo Experience</Link>
        </div>
      </div>
    </footer>
  );
}
