# Solevista — footwear catalogue

A catalogue site with a cart that sends instead of charging. Sending it opens an
in-app conversation with the shop, and that thread is where fit, availability and
delivery get settled. Customers sign in with a one-time code over WhatsApp.

Built to the *Leather footwear catalog — design architecture v1.0* spec:
editorial minimalism on a Swiss grid, warm-neutral, zero manufactured depth.

## The catalogue

Taxonomy is **Trends Footwear's own department and category structure** — 4
departments, 31 categories, 65 placeholder styles, priced in INR.

    Men      Formals · Casual · Boots · Slip-on · Sandals · Outdoor · Clogs · Slider · Flip flop
    Women    Heels · Pumps · Ballerina · Flats · Sneakers · Lifestyle · Wedges · Clogs · Slider · Flip flop
    Kids     Shoes · Sandals · Ballerina · Heels · Clogs · Slider · Flip flop
    Sports   Running shoes · Walking shoes · Activewear · Sandals · Flip flop

URLs are `/men/formals`, `/women/heels`, `/kids/slider`, `/sports/running-shoes`.
`/shoes` is everything in one grid.

Two judgement calls made while adopting it, both reversible:

- **Accessories (handbags, sling bags, wallets) is dropped.** Every page, facet
  and size control here assumes a shoe. Bags need a parallel schema and would
  dilute a catalogue the design spec defines as footwear.
- **Sports stays a department** even though it cuts across gender, because that
  is how the range is merchandised. Size runs come from `size_profile`, not from
  the department, so a unisex runner sizes correctly inside it.

### Why the schema is mostly nullable

A Goodyear-welted oxford and a kid's flip-flop are in the same catalogue. The
flip-flop has no last, no welt, no lining, no patina and no width fitting, so
those fields are `null` rather than empty strings, and the product page drops
the rows instead of rendering blanks. `resoleable` is derived from the
construction, not asserted by hand. The construction cross-section — the spec's
signature element — renders only for the constructions that have one, and the
craft page says plainly why a moulded slider has no diagram.

### Four size runs, not one

`men` UK 6–12 · `women` UK 3–8 · `kids` UK 8–13 then 1–5 · `unisex` UK 5–12.

Sizes are stored as **labels with an explicit sort order**, because a kid's UK 13
is smaller than a UK 1 and any numeric sort gets that wrong. US and EU are locked
conversion tables per run, not arithmetic — women's US is UK + 2, men's is UK + 1,
and the continental scale does not step evenly.

---

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

That is the whole setup. No database server, no API keys, no Docker. The
first request creates `data/solevista.db` via Node's built-in `node:sqlite`.

```bash
npm run build            # production build
npm start                # serve the build
npm run typecheck        # tsc --noEmit
npm run catalog:check    # schema validation, plate well-formedness, photo coverage
npm run whatsapp:doctor  # validate Cloud API credentials and templates
npm run db:reset         # delete the local database
```

`catalog:check` also verifies every generated placeholder plate is well-formed
XML. That is not busywork: a duplicate attribute is legal in HTML but makes an
SVG unparseable through `<img>`, and the image then silently has no intrinsic
size. It has already caught one regression.

Environment lives in `.env.local` (already generated with a session secret) and
is documented in `.env.example`.

---

## How enquiries work

There is no checkout. Two entry points, both ending in a message:

| Action | Where | What happens |
|---|---|---|
| **Enquire on WhatsApp** | product page, sticky mobile bar | Opens the customer's WhatsApp with the style, size, width, SKU and a reference pre-written. Records the enquiry server-side in the same request. |
| **Add to enquiry list** | product page | Adds to the right-side drawer (the cart, repurposed). Multiple styles, quantities, a note, and a WhatsApp/email choice — then one message. |

### The delivery adapter

The thread is the system of record; WhatsApp and email are mirrors of it.
`src/lib/whatsapp.ts` and `src/lib/email.ts` are adapters with three tiers, and
they upgrade purely by adding environment variables:

1. **Deep link — always on, needs nothing.** `wa.me` opens the customer's own
   WhatsApp addressed to `NEXT_PUBLIC_WHATSAPP_BUSINESS_NUMBER` (**+91 7007271093**)
   with the message pre-written. This is the path that works today.
2. **Email — on when `RESEND_API_KEY` is set.** Sales gets the enquiry; the
   customer gets a copy. Resend's free tier, called over plain `fetch`, no SDK.
3. **WhatsApp Cloud API — on when `WHATSAPP_ACCESS_TOKEN` and
   `WHATSAPP_PHONE_NUMBER_ID` are set.** Login codes and enquiry notifications
   are then sent server-side without the customer doing anything.

With nothing configured, every send resolves to a **console delivery** — the
message is printed to the server log — so the entire flow, login included, is
exercisable locally.

The `wa.me` window is opened **synchronously inside the click handler**, before
the `POST` is awaited. Awaiting first puts it behind the popup blocker.

### Why the reference is generated on the client

`newReference()` runs in the browser so the deep-link text and the stored
database row carry the same code (`SV-K7M2Q`). When the customer's WhatsApp
message arrives, you can match it to the record even if they never filled in a
name.

### Server-side trust boundary

`POST /api/enquiries` never trusts the client for price or product identity. It
rebuilds every line from the catalog by SKU and keeps only the customer's own
selections (size, width, quantity, note). Sending `{"price": 1}` stores the real
£425.

---

## Login

Phone number + six-digit code over WhatsApp. No passwords. Required before any
cart can be sent — see above.

- Codes are HMAC-hashed, expire in 10 minutes, allow 5 wrong guesses, are
  rate-limited to 5 per hour per number with a 45-second resend cooldown.
- Sessions are HMAC-signed HTTP-only cookies. No JWT library, no auth service.
- **Before you have Meta credentials:** with `OTP_DEV_ECHO="true"` and WhatsApp
  unconfigured, the code is printed to the server console *and* shown in the
  sign-in UI. Login works from the first `npm run dev`.

Meta requires an approved **authentication-category template** for login codes —
free-form text will not deliver outside an open 24-hour service window. Set
`WHATSAPP_OTP_TEMPLATE` to its name once approved.

---

## Adding products

**Two things per product: a row in `catalog/products.csv` and a folder of photos
in `public/photography/<model>/`.** No admin login, no import step, no database
— save the file and reload.

`catalog/README.md` is the full column reference, with every valid value listed
and a worked example. Start with:

```bash
cp catalog/products.example.csv catalog/products.csv
npm run catalog:check
```

The CSV replaces the 65 built-in placeholder styles the moment it has rows.
Delete it and they come back, which is useful for design review.
`catalog:check` reports every problem with its row number and refuses to pass.

## Photography

Drop files into `public/photography/<model>/`. No import step, no rebuild.

The site adapts to whatever exists, per SKU:

| Photos | Behaviour |
|---|---|
| 8 | Full fixed angle sequence. Gallery complete, tile hover swap active. |
| 2–7 | Gallery shows exactly those, in sequence order. Hover swap active. |
| 1 | Grid tile and PDP hero. Hover swap and dot indicator disabled. |
| 0 | Generated plate placeholders, so the page is reviewable before the shoot. |

Filenames may be the role slug (`profile-outer.jpg`), numeric-prefixed
(`2-profile-outer.jpg`), or anything at all — unrecognised names fill the next
free role in sequence order, sorted by filename. Full detail and the eight-angle
list are in `public/photography/README.md`; run `npm run photos:report` for
per-SKU coverage.

Real photos go through `next/image` (AVIF → WebP, srcset, `quality=55`).
Placeholders are inline SVG served from `/api/img/[sku]/[role]` and are never
re-encoded. Both sit in an `aspect-ratio` container, so nothing shifts when real
files land.

**The spec says a missing image role should fail validation rather than render a
gap.** That is enforced against the catalog schema, but relaxed for
photography — a hard failure would stop you launching with partial coverage.
The report tells you exactly what is missing instead.

---

## Where the spec lives in the code

| Spec section | Code |
|---|---|
| §2 Colour tokens | `src/styles/tokens.css` |
| §3 Typography | `tokens.css` scale + `base.css` type classes; `next/font` in `layout.tsx` |
| §4 Spacing and grid | `tokens.css` breakpoint blocks; `.container` / `.grid` in `base.css` |
| §5 Surface treatment | `base.css` — radius 0/2/16, one hairline, focus ring |
| §6 Photography | `src/lib/photos.ts`, `src/lib/placeholder.ts`, `public/photography/` |
| §7 Motion | duration/easing tokens; `prefers-reduced-motion` block in `base.css` |
| §8 Components 01–31 | `src/components/` |
| §9 **Signature element** | `src/components/ConstructionDiagram.tsx` |
| §10 Page architecture | `src/app/` — including page 11, the cart |
| §11 Content model | `src/data/types.ts`, `taxonomy.ts`, `sizing.ts`, `seeds.ts`, `catalog.ts` |
| §12 Accessibility | throughout; audited clean, see below |
| §13 Performance | see the budget note below |

### The signature element

`ConstructionDiagram.tsx` is one SVG with eight layer IDs — upper, lining,
insole, welt, cork bed, midsole, outsole, heel stack — drawn once at hairline
weight and styled per context:

- **Product page**, inside the construction accordion, with the layers that
  define *that* construction in `--accent` and the rest at 30%. A Blake-stitched
  shoe and a Goodyear-welted shoe render visibly different diagrams.
- **Craft page**, at display scale, as the hero, with a numbered key.
- **Resoling page**, highlighting exactly the layers a resole replaces.

Never animated on scroll.

---

## Stack

- **Next.js 16 / React 19**, App Router, TypeScript. Catalogue pages are
  statically generated; only `/account`, `/search`, `/shoes` and the collection
  pages (which read search params) render on demand.
- **`node:sqlite`** — Node 26's built-in SQLite. The catalogue is static data in
  `src/data/`; the database holds only what changes: accounts, login codes,
  enquiries, newsletter signups.
- **Zero runtime dependencies beyond React and Next.** No ORM, no auth library,
  no component library, no CSS framework, no native builds, no services.
  `npm install` pulls 28 packages.

Switching SQLite for Postgres later means replacing `src/lib/db.ts` — the query
surface is five tables and about a dozen statements.

---

## Accessibility

WCAG 2.2 AA. Audited against the live DOM with `@accesslint/core`:

```
/                                          No violations
/shoes                                     No violations
/products/ashdown-cap-toe-oxford-black     No violations
/craft                                     No violations
/account                                   No violations
```

Notable: sold-out sizes carry a diagonal strike, `aria-disabled` and a
visually-hidden "sold out" — never reduced opacity alone. Swatches carry the
colour name as text. Filter changes announce the new result count in a live
region. The construction diagram's inactive legend rows say "not part of this
construction" to screen readers, because colour alone must not carry meaning.

---

## Performance budget — one target missed

| Metric | Budget | Actual |
|---|---|---|
| Initial CSS, gzipped | — | **8.2 KB** |
| Font files | 4 max | **2** (Newsreader + Inter, 400/500, latin, woff2, swap) |
| CLS | < 0.02 | `aspect-ratio` on every image container |
| Initial JS, gzipped | **< 120 KB** | **184 KB** ✗ |

Of that 184 KB, about **156 KB is the Next 16 + React 19 client floor** (React
DOM, the App Router runtime, the Turbopack loader) and about **28 KB is
application code** across every client component on the page. No catalogue data
reaches the browser.

There is no way to reach 120 KB on this framework. The spec's other suggested
stack, **Astro**, would land around 20–30 KB by shipping no client runtime at
all and hydrating only the drawer, filter sheet and sign-in form as islands. The
server routes here (`src/app/api/*`) port to Astro endpoints almost unchanged;
the components would need converting. It is a real day of work, not a rewrite —
flagging it rather than quietly missing the number.

---

## Deliberate deviations from the spec

1. **Cart sends, it does not charge.** Components 04 (cart drawer), 11 (cart
   page), 16 (buy panel) and 23 (sticky buy bar) are all implemented, but they
   terminate in a conversation rather than a checkout. Page 12 (checkout) does
   not exist and is not planned.
2. **Page 14, Journal**, is not built. Nothing else in §10 is missing.
3. **Photography completeness is a report, not a build failure** — see above.
4. **Colour swatches are generated grain SVGs** until real 48px crops land in
   `public/photography/`. They are never CSS colour chips, and `swatchSrc()`
   prefers the real grain macro the moment one exists.
5. **No discount badges.** `mrp` exists on the schema because a real retailer
   needs it, and a marked-down style shows the old price struck through — but
   never a percentage badge, per §15.
