# Shop design

Date: 2026-12-31. Status: built.

## Why

A small shop sells makeup, bags, gift packs and accessories to women, mostly
people on a phone who arrive from a social post or a WhatsApp chat. They should
fall for the products quickly and send an order without an account or a payment
form. Running the shop should cost nothing.

**It works if** a first-time visitor on a phone goes from landing to a ready
WhatsApp message in under a minute, and the owner adds a product from a phone in
about the same time.

**It fails if** the animation gets in the way: slow first view, jumpy scrolling,
buttons that move while being tapped.

## Decided by the user

- Cloudflare free plan: Astro on Workers, D1 for products, Workers KV for photos. R2 holds more, but needs
  a checkout in the Cloudflare account and can create a bill.
- Orders open WhatsApp with a ready message. No online payment, accounts or order history.
- Shop page, product page, cart, private admin page made for a phone.
- Impressive animation, simple to use, works on all devices.
- Prices in Moroccan dirham (DH).
- The shop speaks French, Arabic and English.
- The owner sets everything else on the admin page: products, shop name, WhatsApp number.

## Decided by the builder (easy to change)

| Call | Why | Where to change |
|---|---|---|
| Starting categories: Makeup, Bags, Gift packs, Accessories | "makeup and packs and the women stuff" | Admin, Settings |
| New visitors get their phone's language, French when it is another one | Most common written language for shopping in Morocco | `src/lib/lang.ts` |
| One language per product is enough, the others are optional | Adding a product must stay a one-minute job | Admin |
| The admin page itself is in English | One person uses it | `src/components/admin` |
| Name, city/address and note are optional in the cart | Saves a round of questions in chat without blocking the order | `src/config/shop.ts` |
| Drawn sample products, not stock photos | No copyright risk, and they show the layout until real photos exist | Delete them in admin |
| One owner password, no user accounts | One person runs the shop | Worker secret |

## Look

**Idea: the swatch.** People test makeup by swiping it on skin. That swipe is the
shop's one signature. A lipstick draws a smear across the first screen, tapping a
shade redraws it, and the whole page takes on that shade. Everything else stays
quiet so this is what people remember.

| Token | Value | Use |
|---|---|---|
| Paper | `#FFF8F9` | page |
| Ink | `#2A0B17` | text, a wine black |
| Ink soft | `#6E4654` | secondary text |
| Blush | `#FBE3E8` | tinted surfaces |
| Plum | `#3D0E28` | footer and steps band |
| Shade | `#C4123F` by default | buttons, smear, focus; changes with the chosen shade |
| WhatsApp | `#0B7A3E` | only the order button |

Every selectable shade must reach 4.5:1 against white, because it sits behind
white button text.

**Type.** Bodoni Moda for the name, headlines and product names: the high contrast
of cosmetics packaging. Hanken Grotesk for everything read or tapped. In Arabic,
Amiri keeps the thick-and-thin strokes and Readex Pro takes over the small text. All are
hosted with the site, and Arabic fonts only load where Arabic is shown.

**Shape.** Photos sit on a tint of the product's own shade. Corners: 20px on
photos, full round on buttons. No card borders and no resting shadows.

## Layout

Phone (360 to 767px)

```
+---------------------------+
| Shop name       FR  Bag 2 |
|                           |
| Pick your                 |
| shade.                    |
| ~~~~~~~~~~~smear~~~~~~[]> |
| (o) (o) (o) (o) (o)       |
| [ See the products ]      |
+---------------------------+
| All  Makeup  Bags  Gift > |  sticks to the top
| +--------+  +--------+    |
| | photo  |  | photo  |    |
| |      + |  |      + |    |
| +--------+  +--------+    |
| Name        Name          |
| 180 DH      240 DH        |
+---------------------------+
| [ View bag . 2 . 420 DH ] |  thumb reach, once the bag has items
+---------------------------+
```

- Tablet (768 to 1099px): three columns. Desktop (1100px and up): four, with the
  smear running the full width behind the headline.
- Product page: swipeable photos above the details on a phone, side by side from
  768px. The add button stays at the bottom of a phone screen.
- Bag: a sheet from the bottom on phones, a panel on the right from 768px.

## Motion

| Moment | What moves | Length |
|---|---|---|
| Landing | Lipstick travels, bristle strokes draw behind it, headline rises | 1.4s, once |
| Shade tapped | Smear redraws, buttons fade to the new colour | 0.9s |
| Scrolling | Cards rise and settle as they enter | tied to scroll |
| Hover, mouse only | Smear wipes in behind the product | 0.45s |
| Add to bag | Photo flies to the bag, count bumps | 0.6s |
| Open a product | Photo grows into the product page | 0.4s |

Rules: only `transform`, `opacity` and stroke offset animate. Nothing blocks a tap
or delays text. With "reduce motion" on, everything appears in its final state.
Content is visible without JavaScript or scroll-animation support.

## UX rules every screen must pass

1. Tap targets at least 44 x 44px, with 8px between them.
2. Text contrast 4.5:1; controls and focus rings 3:1.
3. Everything works by keyboard, focus is visible, and the bag traps and returns focus.
4. Form fields use 16px text or larger, so iPhones do not zoom.
5. No sideways scrolling from 320px to 1920px, and at 200% text size.
6. Images reserve their space, so nothing jumps.
7. Colour is never the only signal: shades have names, sold-out says so.
8. Buttons say what happens ("Order on WhatsApp"), errors say how to fix it, empty
   screens say what to do next.
9. Respect notches and home bars (`env(safe-area-inset-*)`).

## Languages

- Each language has its own address: `/fr`, `/ar`, `/en`. `/` sends visitors to theirs. A
  shared link therefore opens in the language it was shared in.
- Arabic is mirrored: text, layout, the bag's side of the screen, and the lipstick, which
  paints from right to left. Letters are never spaced or slanted, because that breaks Arabic.
- A missing translation shows the text in another language, never a blank.
- The menu names each language in its own script, and the choice is remembered.
- The WhatsApp message is in the customer's language.
- Prices: `349,50 DH` in French, `349.50 DH` in English, `349,50 درهم` in Arabic.

## Data

`products`: id (slug), name and description (JSON, one text per language), category,
price_cents, shade (hex), options (JSON list of `{id, name, hex}`), photos (JSON list of
URLs), sold_out, created_at, updated_at.

`settings`: one row with a JSON value: shop name, tagline, WhatsApp number, categories.
Until it is saved, the shop uses the starting values in `src/config/shop.ts`, and the bag
says that orders open soon instead of linking to a missing number.

`login_attempts`: ip, count, window_start. Five wrong passwords lock that connection
out for 15 minutes. A try is counted before its password is checked, so guesses sent at
the same moment do not slip past. All IPv6 addresses of one connection count as one.

The bag lives in the browser. When it opens, prices and stock are checked against
the DB, so an old bag cannot send an old price.

## Staying free

The free plan gives each request 10 ms of processing. Building a page can come close, and
grows with the catalog, so Cloudflare keeps built pages for 10 minutes and serves the copy
without running the shop's code. Every change in admin drops the copies. Prices in the bag,
admin pages and errors are never stored.

## Out of scope

Payment, accounts, order history, stock counts, discount codes, several admins.
