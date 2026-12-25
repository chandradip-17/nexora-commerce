# NEXORA

Discover. Personalize. Experience.

An AI shopping experience with 41 products, a catalog-grounded assistant, sentence search, visual search, comparison, smart bundles and a full demo checkout. It runs with no accounts and no keys.

## Run it

Needs Node 20.9 or newer (`npm test` needs Node 22.18 or newer).

```bash
npm install
npm run dev
```

Open http://localhost:3000. For the fastest version, which is best for presenting:

```bash
npm run build
npm start
```

## Present it

Open `/demo` (linked as **Demo Experience** in the footer) and choose **Start the tour**. Seven steps: homepage, sentence search, NEXORA AI, comparison, bundle, bag, checkout. Starting the tour resets the store, and **Reset the demo** clears it at any time. Once the server is running, no internet connection is needed.

## Optional services

Copy `.env.example` to `.env.local`, fill in what you want and restart.

| Setting | What it turns on | Without it |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Live answers in NEXORA AI, and image understanding in visual search | A built-in catalog engine, labelled **Demo mode**. Visual search matches on colour and mood |
| `NEXORA_AI_MODEL` | A different Claude model | `claude-opus-5-6` |
| `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Real accounts, with synced preferences, wishlist and orders | Demo accounts kept in the browser |

The app switches AI on only when `ANTHROPIC_API_KEY` is set. Create the key in the [Claude Console](https://platform.claude.com). The default model, Claude Opus 5.6, needs 30-day data retention; under zero data retention, set `NEXORA_AI_MODEL=claude-opus-5-5`.

For Supabase, run `supabase/schema.sql` in the SQL editor before adding the two values.

**Test both before relying on them.** They were written against the current SDKs, but no keys were available during development, so neither has been run against the live service.

## What is simulated

- **Payment.** No card details are requested and nothing is charged. The server recalculates every price from the catalog.
- **Demo accounts.** They live in one browser and are not secure sign-in.
- **Products, prices, ratings and reviews.** Invented sample data.
- **Newsletter.** The address is checked, then discarded.

## Where things are

| Path | Contents |
| --- | --- |
| `src/data/products.ts` | The catalog |
| `src/lib/search.ts`, `recommend.ts`, `bundles.ts`, `visual.ts`, `pricing.ts` | Search, ranking, bundles, visual matching, totals |
| `src/lib/assistant/` | NEXORA AI: `model.ts` calls Claude, `local.ts` is the demo engine |
| `src/lib/store.ts` | Browser state and persistence |
| `src/app/api/` | Assistant, visual search, orders, newsletter |
| `src/components/` | Interface |
| `src/app/globals.css` | Colour, type and spacing tokens |

## Checks

```bash
npm run typecheck
npm test
npm run build
```

Image sources and licences are in [CREDITS.md](CREDITS.md).
