# Beauty shop implementation plan

**Goal:** a free-to-run catalog shop whose cart opens WhatsApp with a ready order, plus a private admin page.

**Architecture:** Astro renders pages on a Cloudflare Worker from D1. React is used only
for the bag and the admin page, and only in the browser, so the Worker stays inside the
free plan's 10 ms of CPU per request. Rules (money, cart, order text, validation,
sessions) are plain functions in `src/lib`, tested without a browser.

**Tech stack:** Astro 7, @astrojs/cloudflare 15, React 19, nanostores, D1, Workers KV, TypeScript 6, Vitest, Playwright.

**Spec:** [DESIGN.md](DESIGN.md). Run by one builder in one session. Nothing is committed: the user has not asked for git.

## Global constraints

- Money is whole cents everywhere; only `formatMoney` makes text.
- Shop facts (name, phone, currency, categories) live only in `src/config/shop.ts`.
- The nine UX rules in DESIGN.md apply to every screen.
- No secret in the code: `ADMIN_PASSWORD` and `SESSION_SECRET` are Worker secrets, `.dev.vars` locally.

## Review focus

1. A bag saved last week holds an old price, a sold-out or a deleted product: it is corrected and the customer is told (Task 3, Task 4).
2. Browser storage is blocked or holds junk: the shop still works with an empty bag (Task 3).
3. Names with `&`, `#`, accents, emoji or Arabic reach WhatsApp intact (Task 2).
4. The owner types a price as `18,50`: it is saved as 18.50 (Task 2).
5. Two products share a name, or a name has no Latin letters: each still gets its own address (Task 2).

## Tasks

### 1. Project, database, samples
Files: `astro.config.mjs`, `cloudflare.config.ts`, `tsconfig.json`, `db/migrations/0001_init.sql`,
`scripts/make-sample-art.mjs`, `src/config/shop.ts`.
- [x] `npm run art` writes 12 drawn products to `public/samples/` and `db/samples/0001_sample_products.sql`
- [x] `npm run db:local` succeeds and `select count(*) from products` gives 12

### 2. Rules
Files: `src/lib/{money,order,product,color,session}.ts`, tests in `tests/unit/`.
- `formatMoney(cents: number): string`, `parsePrice(text: string): number | null`
- `buildOrderMessage(lines: BagLine[], customer: Customer): string`, `whatsappUrl(message: string): string`
- `parseProductInput(data: unknown): { ok: true; value: ProductInput } | { ok: false; errors: Record<string, string> }`
- `slugify(name: string): string` (falls back to `item`), `contrastWithWhite(hex: string): number`
- `createSession(secret, now): Promise<string>`, `isValidSession(token, secret, now): Promise<boolean>`, `samePassword(a, b): Promise<boolean>`
- [x] Tests first: `parsePrice('18,50') === 1850`, `parsePrice('abc') === null`, `parsePrice('-3') === null`
- [x] The message decoded from the URL equals the message built, for `Rouge & Co #5`, `Crème`, `أحمر`
- [x] A session fails when altered, when expired (7 days) and with another secret

### 3. Bag
Files: `src/lib/bag.ts` (pure), `src/lib/bag-store.ts` (browser), `src/components/bag/Bag.tsx`.
- `addLine`, `setQuantity` (1 to 20, 0 removes), `bagTotal`, `bagCount`, `readSavedBag(text: string | null): BagLine[]`
- `reconcile(lines: BagLine[], fresh: PublicProduct[]): { lines: BagLine[]; changes: string[] }`
- [x] `readSavedBag('{junk')` gives `[]`; `reconcile` updates a price, drops sold-out and deleted items, and names each in `changes`

### 4. Shop pages
Files: `src/pages/{index,404}.astro`, `src/pages/p/[id].astro`, `src/pages/api/products.ts`,
`src/pages/photos/[key].ts`, `src/server/products.ts`, `src/components/*.astro`, `src/scripts/shop.ts`, `src/styles/global.css`.
- [x] Filter, shade picker, add from a card, product options and quantity, link previews
- [x] Unknown product gives a 404 page with a way back

### 5. Admin
Files: `src/middleware.ts`, `src/server/login-attempts.ts`, `src/pages/admin/*`, `src/pages/api/admin/*`, `src/components/admin/*`.
- [x] Every `/api/admin/*` route except login answers 401 without a session, and 403 from another origin
- [x] Sixth wrong password answers 429
- [x] Photos are shrunk to 1200px in the browser; the server accepts only real JPEG, PNG or WebP up to 3 MB
- [x] Deleting a product deletes its uploaded photos

### 6. Motion
- [x] The six moments in DESIGN.md, and a still version under "reduce motion"

### 7. Checks
Files: `tests/e2e/*.spec.ts`, `playwright.config.ts`.
- [x] Order flow, admin flow, accessibility scan, no sideways scroll and tap sizes at
  320, 390, 768, 844 (sideways), 1024 and 1440px, in Chromium and Firefox
- [x] `npm run check`, `npm test`, `npm run build` all clean

### 8. Handover
- [x] `README.md`: change shop facts, run locally, deploy step by step, add products

## Added later: languages, dirhams and settings

Asked for on 2026-12-31, after the first version. The design is in DESIGN.md, under
"Languages" and "Data".

- [x] Texts in the database hold one version per language, with a fallback
- [x] `/fr`, `/ar` and `/en`, a language menu, and Arabic mirrored with its own fonts
- [x] Prices in DH, and orders written in the customer's language
- [x] Shop name, WhatsApp number, tagline and categories in admin
- [x] Browser tests in all three languages, on their own database
