import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "NEXORA: Discover. Personalize. Experience.", template: "%s | NEXORA" },
  description: "A considered store with an assistant that knows every product in it. Search in plain language, compare side by side and build whole sets to a budget.",
  openGraph: { siteName: "NEXORA", type: "website", images: ["/images/scenes/desk-day.webp"] },
};

export const viewport: Viewport = { themeColor: "#f8f6f1", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>
        <Providers>
          <Header />
          <main id="main" tabIndex={-1} className="min-h-[70vh] outline-none focus-visible:outline-none">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
