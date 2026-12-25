# NEXORA

Discover. Personalize. Experience.

An AI shopping experience with 41 products, a catalog-grounded assistant, sentence search, visual search, comparison, smart bundles and a full demo checkout. Accounts, saved items and orders live in Neon Postgres. It also runs with no database and no keys.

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
| `DATABASE_URL` | Real accounts. Bag, wishlist, preferences and orders follow the shopper between devices, and newsletter sign-ups are stored | Demo accounts and orders kept in the browser |
| `DATABASE_DNS` | A DNS server for database lookups only, such as `1.1.1.1`. For networks that refuse Neon addresses | The system DNS |

The app switches AI on only when `ANTHROPIC_API_KEY` is set. Create the key in the [Claude Console](https://platform.claude.com). The default model, Claude Opus 5.6, needs 30-day data retention; under zero data retention, set `NEXORA_AI_MODEL=claude-opus-5-5`.

**Test the AI key before relying on it.** No key was available during development, so live Claude answers have not been run.

## Database

1. In the [Neon Console](https://console.neon.tech), open the project, choose **Connect** and copy the pooled connection string.
2. Put it in `.env.local` as `DATABASE_URL`. It gives full access to the database, so never commit it.
3. Create the tables. This is safe to repeat:

```bash
npm run db:setup
```

If that reports the address cannot be found, your router or provider is refusing Neon lookups. Add `DATABASE_DNS=1.1.1.1` to `.env.local` and run it again.

How it behaves:

- Passwords are stored as salted scrypt hashes, and sessions as hashes of random tokens in an HTTP-only cookie that lasts 30 days.
- Sign-up, sign-in and password checks are rate limited in the database.
- Signing in joins the browser's bag and wishlist with the account's. Signing out clears them from the browser.
- A guest's orders move into the account they next sign in to from the same browser.
- If the database cannot be reached, checkout still finishes and says the order is kept in that browser only.
- There is no email service, so there is no email confirmation or password reset.

## Deploy on Vercel

Add `DATABASE_URL` under **Settings, Environment Variables**, then deploy. Leave `DATABASE_DNS` out. Local development and the live site share one database if they use the same string; use a Neon branch to keep them apart.

## What is simulated

- **Payment.** No card details are requested and nothing is charged. The server recalculates every price from the catalog.
- **Demo accounts.** Only used without a database. They live in one browser and are not secure sign-in.
- **Stock.** Orders do not reduce it, so the demo store never sells out.
- **Products, prices, ratings and reviews.** Invented sample data.
- **Newsletter.** Addresses are stored when there is a database. No letters are sent.

## Where things are

| Path | Contents |
| --- | --- |
| `src/data/products.ts` | The catalog |
| `src/lib/search.ts`, `recommend.ts`, `bundles.ts`, `visual.ts`, `pricing.ts` | Search, ranking, bundles, visual matching, totals |
| `src/lib/assistant/` | NEXORA AI: `model.ts` calls Claude, `local.ts` is the demo engine |
| `src/lib/store.ts` | Browser state and persistence |
| `src/lib/auth.ts`, `account.ts` | Sign-in and sync in the browser |
| `src/lib/server/` | Database client, sessions, rate limits |
| `db/schema.sql` | Database tables |
| `src/app/api/` | Accounts, assistant, visual search, orders, newsletter |
| `src/components/` | Interface |
| `src/app/globals.css` | Colour, type and spacing tokens |

## Checks

```bash
npm run typecheck
npm test
npm run build
```

Image sources and licences are in [CREDITS.md](CREDITS.md).
