import type { Metadata } from "next";
import { LinkButton } from "@/components/ui";
import { policies } from "@/lib/policies";

export const metadata: Metadata = { title: "Support", description: "Delivery, returns, payment and discount codes at NEXORA." };

export default function SupportPage() {
  return (
    <div className="wrap grid gap-14 pt-12 pb-24 md:pt-20 lg:grid-cols-2 lg:gap-24">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h1 className="text-page">Good to know</h1>
        <p className="mt-6 max-w-md text-lg text-muted">The short version of everything people ask. NEXORA AI knows all of this too.</p>
        <LinkButton href="/assistant" variant="ai" size="lg" className="mt-8">Ask NEXORA AI</LinkButton>
      </div>
      <div className="border-t border-rule">
        {Object.entries(policies).map(([id, p]) => <section key={id} id={id} className="border-b border-rule py-8"><h2 className="text-title">{p.title}</h2><p className="mt-3 max-w-xl text-lg">{p.text}</p></section>)}
      </div>
    </div>
  );
}
