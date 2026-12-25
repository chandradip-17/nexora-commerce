"use client";

import Link from "next/link";
import { useMemo } from "react";
import { signOut } from "@/lib/auth";
import { AccountSettings } from "./account-settings";
import { getProduct } from "@/lib/catalog";
import { formatDate, formatPrice } from "@/lib/format";
import { recommend } from "@/lib/recommend";
import { emptyPreferences, useStore } from "@/lib/store";
import type { Aesthetic, Interest } from "@/lib/types";
import { aestheticLabels } from "./home/sections";
import { ProductCard, ProductGrid } from "./product-card";
import { Button, Chip, LinkButton, PageHeader, Skeleton } from "./ui";

const interests: Record<Interest, string> = { work: "Work", music: "Music", travel: "Travel", style: "Style", home: "Home", wellness: "Wellness" };
const budgets = [0, 1500, 3000, 5000, 10000, 20000];

export function ProfileView() {
  const { hydrated, user, preferences: p, setPreferences, viewed, wishlist, cart, orders, toast } = useStore();
  const picks = useMemo(() => recommend({ preferences: p, viewed, wishlist, cart: cart.map((l) => l.productId) }, 8), [p, viewed, wishlist, cart]);
  if (!hydrated) return <div className="wrap py-16"><Skeleton className="h-16 w-72" /><Skeleton className="mt-10 h-96" /></div>;
  const flip = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const any = p.aesthetics.length + p.interests.length + p.budget > 0;
  const stat = "block border-t border-rule py-5 transition-colors hover:text-violet-deep";
  return (
    <>
      <PageHeader title={user ? `Hello, ${user.name.split(" ")[0]}` : "Your taste, saved"} text={user ? (user.source === "local" ? "You are using a demo account kept in this browser." : user.email) : "Tell NEXORA what you like and the whole store rearranges around it. No account needed."}>
        {user ? <Button variant="outline" onClick={async () => { const result = await signOut(); toast(result.ok ? "You are signed out" : result.error); }}>Sign out</Button> : <LinkButton href="/register" variant="outline">Create an account</LinkButton>}
      </PageHeader>
      <div className="wrap grid gap-14 pb-20 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-20">
        <div className="space-y-10">
          <fieldset><legend className="mb-4 text-title font-display font-semibold">What feels like you?</legend><div className="flex flex-wrap gap-2.5">{(Object.keys(aestheticLabels) as Aesthetic[]).map((a) => <Chip key={a} className="min-h-12! px-5!" active={p.aesthetics.includes(a)} onClick={() => setPreferences({ ...p, aesthetics: flip(p.aesthetics, a) })}>{aestheticLabels[a]}</Chip>)}</div></fieldset>
          <fieldset><legend className="mb-4 text-title font-display font-semibold">What are you into?</legend><div className="flex flex-wrap gap-2.5">{(Object.keys(interests) as Interest[]).map((i) => <Chip key={i} className="min-h-12! px-5!" active={p.interests.includes(i)} onClick={() => setPreferences({ ...p, interests: flip(p.interests, i) })}>{interests[i]}</Chip>)}</div></fieldset>
          <fieldset><legend className="mb-4 text-title font-display font-semibold">Comfortable price for one thing?</legend><div className="flex flex-wrap gap-2.5">{budgets.map((b) => <Chip key={b} className="min-h-12! px-5!" active={p.budget === b} onClick={() => setPreferences({ ...p, budget: b })}>{b ? `Up to ${formatPrice(b)}` : "No limit"}</Chip>)}</div></fieldset>
          {any && <button type="button" onClick={() => setPreferences(emptyPreferences)} className="font-medium underline underline-offset-4 hover:text-violet-deep">Start over</button>}
        </div>
        <nav aria-label="Your account" className="border-b border-rule text-lg">
          <Link href="/orders" className={stat}><span className="flex justify-between font-semibold">Orders<span className="tabular-nums">{orders.length}</span></span>{orders[0] && <span className="text-base text-muted">Latest {formatDate(orders[0].createdAt)}, {formatPrice(orders[0].totals.total)}</span>}</Link>
          <Link href="/wishlist" className={stat}><span className="flex justify-between font-semibold">Wishlist<span className="tabular-nums">{wishlist.length}</span></span></Link>
          <Link href="/cart" className={stat}><span className="flex justify-between font-semibold">Bag<span className="tabular-nums">{cart.length}</span></span></Link>
        </nav>
      </div>
      <section className="wrap pb-24" aria-labelledby="picks"><h2 id="picks" className="mb-10 text-section md:mb-14">{any ? "Picked for that" : "A place to start"}</h2><ProductGrid>{picks.map((r) => <ProductCard key={r.productId} product={getProduct(r.productId)!} reason={r.reason} />)}</ProductGrid></section>
      {user?.source === "account" && <AccountSettings />}
    </>
  );
}
