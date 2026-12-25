"use client";

import clsx from "clsx";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categories } from "@/lib/catalog";
import { cartCount, useStore } from "@/lib/store";
import { Spark, Wordmark } from "./brand";
import { SafeImage } from "./product-image";
import { Sheet } from "./sheet";
import { IconButton } from "./ui";

const links = [
  { href: "/bundles", label: "Bundles" },
  { href: "/visual-search", label: "Visual search" },
  { href: "/compare", label: "Compare" },
];

function Count({ n }: { n: number }) {
  if (!n) return null;
  return <span className="absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-violet px-1 text-xs leading-none font-bold text-surface tabular-nums">{n > 99 ? "99+" : n}</span>;
}

export function Header() {
  const pathname = usePathname();
  const [shopOpen, setShopOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  const shopRef = useRef<HTMLDivElement>(null);
  const count = useStore(cartCount);
  const saved = useStore((s) => s.wishlist.length);
  const user = useStore((s) => s.user);
  const { openSearch, openAssistant, set } = useStore.getState();

  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setShopOpen(false);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!shopOpen) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !shopRef.current?.contains(e.target as Node)) setShopOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [shopOpen]);

  const active = (href: string) => (pathname.startsWith(href) ? "bg-ink/7" : "");
  const linkClass = "inline-flex min-h-10 items-center rounded-full px-4 text-[0.95rem] font-semibold transition-colors hover:bg-ink/7 focus-visible:rounded-full";

  return (
    <header className="sticky top-0 z-40 border-b border-ink/8 bg-paper/82 backdrop-blur-xl backdrop-saturate-150">
      <a href="#main" className="sr-only rounded-full bg-ink px-5 py-3 font-semibold text-paper focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10">Skip to content</a>
      <div className="wrap flex whitespace-nowrap h-[4.5rem] items-center gap-2">
        <Link href="/" aria-label="NEXORA home" className="mr-3 rounded-lg max-[359px]:mr-0 xl:mr-8"><Wordmark /></Link>

        <nav aria-label="Main" className="hidden items-center lg:flex">
          <div ref={shopRef}>
            <button type="button" aria-expanded={shopOpen} aria-controls="shop-menu" onClick={() => setShopOpen((o) => !o)} className={clsx(linkClass, (shopOpen || pathname.startsWith("/shop") || pathname.startsWith("/category")) && "bg-ink/7")}>Shop</button>
            {shopOpen && (
              <div id="shop-menu" className="absolute inset-x-0 top-full border-b border-ink/8 bg-paper shadow-float">
                <div className="wrap grid grid-cols-6 gap-4 py-8 whitespace-normal">
                  {categories.map((c) => (
                    <Link key={c.slug} href={`/category/${c.slug}`} onClick={() => setShopOpen(false)} className="group rounded-card">
                      <span className="relative block aspect-4/5 overflow-hidden rounded-card bg-plate-ivory">
                        <SafeImage src={c.image} alt="" sizes="16vw" className="transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
                      </span>
                      <span className="mt-3 block font-semibold underline-offset-4 group-hover:underline">{c.name}</span>
                    </Link>
                  ))}
                  <Link href="/shop" onClick={() => setShopOpen(false)} className="group flex aspect-4/5 flex-col justify-between rounded-card bg-ink p-5 text-paper transition-colors hover:bg-ink-3">
                    <span className="font-display text-title font-semibold">Shop the whole collection</span>
                    <span className="text-muted-dark">Filter by price, colour and category</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
          {links.map((l) => <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined} className={clsx(linkClass, active(l.href))}>{l.label}</Link>)}
        </nav>

        <div className="ml-auto flex items-center gap-0.5">
          <button type="button" onClick={() => openSearch()} aria-keyshortcuts="Control+K Meta+K" className="mr-1 hidden min-h-11 items-center gap-2.5 rounded-full border border-rule-strong bg-surface/70 pr-2.5 pl-4 lg:max-xl:pr-4 text-[0.95rem] text-muted transition-colors hover:border-ink hover:text-ink focus-visible:rounded-full md:inline-flex">
            <Search className="size-4" aria-hidden="true" />
            Search
            <kbd className="ml-5 rounded-md lg:max-xl:hidden bg-ink/7 px-2 py-0.5 font-sans text-sm">Ctrl K</kbd>
          </button>
          <IconButton label="Search" className="md:hidden" onClick={() => openSearch()}><Search className="size-5" /></IconButton>
          <button type="button" onClick={() => openAssistant()} className="mx-1 inline-flex min-h-11 items-center gap-2 rounded-full bg-lavender px-4 text-[0.95rem] font-semibold text-violet-deep transition-colors hover:bg-lavender-2 focus-visible:rounded-full max-sm:size-11 max-sm:justify-center max-sm:px-0">
            <Spark /><span className="max-sm:sr-only">Ask AI</span>
          </button>
          <Link href={user ? "/profile" : "/login"} aria-label={user ? `Your profile, ${user.name}` : "Sign in"} title={user ? "Your profile" : "Sign in"} className="hidden size-11 place-items-center rounded-full transition-colors hover:bg-ink/7 focus-visible:rounded-full sm:grid">
            {user ? <span className="grid size-7 place-items-center rounded-full bg-ink text-sm font-bold text-paper">{user.name[0]?.toUpperCase()}</span> : <User className="size-5" />}
          </Link>
          <Link href="/wishlist" aria-label={`Wishlist, ${saved} saved`} title="Wishlist" className="relative hidden size-11 place-items-center rounded-full transition-colors hover:bg-ink/7 focus-visible:rounded-full sm:grid">
            <Heart className="size-5" /><Count n={saved} />
          </Link>
          <IconButton label={`Bag, ${count} ${count === 1 ? "item" : "items"}`} onClick={() => set({ cartOpen: true })}>
            <ShoppingBag className="size-5" /><Count n={count} />
          </IconButton>
          <IconButton label="Menu" className="lg:hidden" onClick={() => setMenuOpen(true)}><Menu className="size-5" /></IconButton>
        </div>
      </div>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} label="Menu" className="max-w-md">
        <div className="flex h-[4.5rem] items-center justify-between px-5">
          <Wordmark />
          <IconButton label="Close menu" onClick={() => setMenuOpen(false)}><X className="size-5" /></IconButton>
        </div>
        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 pb-10">
          <ul className="border-t border-rule">
            {[{ href: "/shop", label: "Shop everything" }, ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name }))].map((l) => (
              <li key={l.href} className="border-b border-rule"><Link href={l.href} onClick={() => setMenuOpen(false)} className="block py-4 font-display text-title font-semibold">{l.label}</Link></li>
            ))}
          </ul>
          <ul className="mt-6 grid grid-cols-2 gap-x-4">
            {[...links, { href: "/assistant", label: "NEXORA AI" }, { href: "/wishlist", label: "Wishlist" }, { href: "/orders", label: "Orders" }, { href: user ? "/profile" : "/login", label: user ? "Profile" : "Sign in" }, { href: "/demo", label: "Demo Experience" }].map((l) => (
              <li key={l.href}><Link href={l.href} onClick={() => setMenuOpen(false)} className="block py-3 font-semibold">{l.label}</Link></li>
            ))}
          </ul>
        </nav>
      </Sheet>
    </header>
  );
}
