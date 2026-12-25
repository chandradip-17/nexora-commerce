"use client";

import "./globals.css";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en-IN">
      <body>
        <main className="wrap grid min-h-dvh place-content-center text-center">
          <h1 className="text-section">NEXORA could not start</h1>
          <p className="mt-4 text-muted">Reload the page to try again.</p>
          <button type="button" onClick={reset} className="mx-auto mt-8 min-h-12 rounded-full bg-ink px-7 font-semibold text-paper">Try again</button>
        </main>
      </body>
    </html>
  );
}
