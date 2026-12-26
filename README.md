<div align="center">

# 🦇 VAMPGEN

### _Gothic Fashion for the Modern Soul_

A full-stack eCommerce storefront — typed catalogue, real authentication, server-authoritative checkout,
reviews, and a cross-device cart — built as a study in production-grade web engineering.

<br/>

[![CI](https://github.com/Avan1sh/VampGen/actions/workflows/ci.yml/badge.svg)](https://github.com/Avan1sh/VampGen/actions/workflows/ci.yml)
![Tests](https://img.shields.io/badge/tests-112_passing-16A34A?style=flat-square)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=flat-square&logo=postgresql&logoColor=white)

### [→ Live Demo](https://vamp-gen.vercel.app)

<sub>The API is on a free tier that sleeps when idle — the first request may take ~50s to wake it.</sub>

</div>

<!--
  SCREENSHOTS — add four images to docs/screenshots/ (see the shot list in
  docs/screenshots/README.md), then delete this line and the two comment
  markers around the block below to publish the gallery.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.png" alt="Home page hero" /></td>
    <td width="50%"><img src="docs/screenshots/shop.png" alt="Shop page with filters" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Home</b> — parallax hero and scroll-driven lookbook</sub></td>
    <td align="center"><sub><b>Shop</b> — filtering and sorting across the catalogue</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/product.png" alt="Product detail page" /></td>
    <td width="50%"><img src="docs/screenshots/mobile.png" alt="Mobile home page" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Product</b> — variants, reviews and verified-purchase badges</sub></td>
    <td align="center"><sub><b>Mobile</b> — 2-up grid, half the scroll depth</sub></td>
  </tr>
</table>

-->

---

## What this is

VAMPGEN is a fictional gothic fashion brand, built as a complete commerce system rather than a UI mock-up.
Products, orders, users, reviews and addresses live in PostgreSQL; the API enforces pricing and stock; the
front end is a typed React app with route-level code splitting and an AVIF image pipeline.

It was built to answer a specific question: **what does this look like when it's done properly?** Money is
never trusted from the client, ownership is re-checked on every write, business rules are unit-tested, and
every push runs lint, typecheck, tests and a production build.

The one deliberate omission is a real payment gateway — checkout is clearly labelled as simulated. Everything
around it (stock reservation, server-side totals, order lifecycle) is real.

---

## Features

| | |
|---|---|
| 🛍️ **Catalogue** | 9 products across 4 collections, variant-aware (size × colour) with per-variant SKU and stock |
| 🔍 **Search & filtering** | Debounced live search overlay, category filters, sorting by price/name/featured |
| 🛒 **Cart** | Variant-keyed, persists for guests in `localStorage` and **syncs to the server** once signed in |
| ❤️ **Wishlist** | Same hybrid model — guest saves merge into the account on sign-in |
| 🔐 **Auth** | Email + password (bcrypt) **and** Google Sign-In, JWT in an httpOnly cookie |
| 💳 **Checkout** | Server recomputes every figure, verifies stock, decrements it in a transaction |
| 📦 **Orders** | Order history, confirmation page, and a validated `PENDING → PAID → SHIPPED → DELIVERED` lifecycle |
| ⭐ **Reviews** | Star ratings with **verified-purchase** badges checked against real orders |
| 🏠 **Address book** | Full CRUD with exactly-one-default invariants |
| 📱 **Responsive** | Mobile-first rework cut the home page from 14.5 to 6.7 screens of scrolling |
| 🎬 **Motion** | Canvas rain behind every page, scroll-driven lookbook, parallax hero, blood-red scroll progress bar, reduced-motion aware |

---

## Architecture

```mermaid
flowchart LR
    subgraph Vercel
        R["React 19 + Vite<br/>TanStack Query"]
    end
    subgraph Render
        E["Express 5<br/>Zod · JWT · Prisma"]
    end
    subgraph Neon
        P[("PostgreSQL<br/>12 models")]
    end

    G["Google Identity"] -.->|ID token| R
    R -->|"fetch · credentials: include"| E
    E -->|Prisma Client| P
```

The web app and API live on **different domains**, which drives two decisions that are easy to get wrong:
session cookies must be `SameSite=None; Secure` in production, and CORS must echo an explicit allow-list
with credentials enabled.

---

## Engineering highlights

The parts worth reading the code for.

<details open>
<summary><b>Money is never trusted from the client</b></summary>

<br/>

The checkout request contains product slugs, variants and quantities — **no prices**. The server resolves each
variant, reads the price from the database, verifies stock, and computes subtotal, shipping and total itself,
all inside a single Prisma transaction that also decrements stock.

The shipping rule lives in one module ([`server/src/lib/pricing.ts`](server/src/lib/pricing.ts)) with the
boundary explicitly tested — a `>=` that becomes a `>` would overcharge every customer who spends exactly the
free-shipping threshold, so there is a test for precisely that.
</details>

<details>
<summary><b>Guest cart → account merge</b></summary>

<br/>

Signing in has to reconcile two carts. Quantities merge with **`max`, not `sum`**: adding 2 on a phone and 1 on
a laptop means the shopper wants 2, and summing would silently inflate their bag.

Unknown or out-of-stock variants are skipped rather than failing the merge, so a stale `localStorage` cart can
never block someone from signing in. The merge is guarded by user id in a ref so React's double-invoked effects
cannot run it twice. — [`CartContext.tsx`](src/context/CartContext.tsx), [`cart.routes.ts`](server/src/modules/cart/cart.routes.ts)
</details>

<details>
<summary><b>Ownership checks return 404, not 403</b></summary>

<br/>

Reviews and addresses belonging to another user return **404**, not 403. A 403 confirms the resource exists,
which turns any id field into an enumeration oracle. The UI receives an `isMine` flag to decide what to render,
but the server re-checks ownership on every write regardless — the flag is a convenience, never the control.
</details>

<details>
<summary><b>Order lifecycle as a tested state machine</b></summary>

<br/>

Order status is a pure transition table ([`orderStatus.ts`](server/src/lib/orderStatus.ts)), not scattered
`if` statements. Orders cannot move backwards, skip a step, or leave a terminal state; cancelling is allowed
before dispatch but not after, because once it is on a van that is a returns problem. Advancing status is
staff-only — customers cannot mark their own parcel delivered.
</details>

<details>
<summary><b>Images: 1.77 MB → 348 KB</b></summary>

<br/>

A [sharp pipeline](scripts/optimize-images.mjs) generates AVIF and WebP at 400/800/1200 widths (never
upscaling past the source) plus a 16px blurred placeholder inlined as base64.

[`ResponsiveImage`](src/components/ResponsiveImage.tsx) serves them through `<picture>` with intrinsic
dimensions to prevent layout shift. The blur is a background on the `<img>` itself, so it paints instantly and
is covered when the real pixels arrive — **no JavaScript, no shift**. `display: contents` keeps `<picture>`
out of layout so existing positioning still applies.
</details>

<details>
<summary><b>Bugs the tooling caught before users did</b></summary>

<br/>

- **Postgres `LIKE` is case-sensitive.** Migrating from SQLite silently broke search — `dark` stopped matching
  *Dark Academia Blazer*. Fixed with `mode: 'insensitive'`, and there is now a regression test for it.
- **A `min-height` that made cards taller.** An `h-full` image inside an indefinite-height flex parent fell back
  to its intrinsic aspect ratio, so *lowering* the constraint inflated the row. Fixed by taking the image out of
  layout flow with `absolute inset-0`.
- **CORS on the wrong domain.** The deployed origin was `vamp-gen.vercel.app`, not `vampgen.vercel.app`. The
  allow-list is now comma-separated and matches exactly — a `vamp-gen-*` wildcard would trust sites anyone can
  register on `vercel.app`. `isOriginAllowed` is unit-tested.
</details>

---

## Tech stack

| Layer | Choices |
|---|---|
| **Front end** | React 19 · TypeScript · Vite 7 · Tailwind CSS · shadcn/ui |
| **State / data** | TanStack Query · React Context · Zod |
| **Motion** | Framer Motion · GSAP · Lenis |
| **API** | Node · Express 5 · TypeScript (tsx) · Zod |
| **Database** | PostgreSQL (Neon) · Prisma 6 |
| **Auth** | JWT in httpOnly cookies · bcrypt · Google Identity Services |
| **Testing** | Vitest · Testing Library · Supertest |
| **CI/CD** | GitHub Actions · Vercel · Render |

---

## Data model

12 Prisma models. Money is stored as **integer cents everywhere** — never floats.

```
World ──< Product ──< Variant ──< CartItem >── Cart >── User
                 │           └──< OrderItem >── Order >──┤
                 ├──< ProductImage                       ├──< Address
                 ├──< Review >───────────────────────────┤
                 └──< WishlistItem >─────────────────────┘
```

Variants carry SKU and stock, so "Midnight Velvet Coat / M / Obsidian" is a distinct sellable unit. Orders
snapshot product name, price and address at purchase time, so later catalogue edits never rewrite history.

> Deeper write-up of the schema and the stack decision: [`docs/BACKEND.md`](docs/BACKEND.md) ·
> API-specific setup: [`server/README.md`](server/README.md)

## API

| Group | Endpoints |
|---|---|
| `/api/auth` | `register` · `login` · `google` · `logout` · `me` |
| `/api/products` | list (filter/sort/search) · detail + related · nested `reviews` (CRUD) |
| `/api/collections` | list · detail with products |
| `/api/cart` | get · add · set quantity · clear · **merge** |
| `/api/wishlist` | get · add · remove · **merge** |
| `/api/addresses` | CRUD · set default |
| `/api/orders` | create · history · detail · **status transition** (staff) |

---

## Testing & CI

**112 tests** across 15 files — [`ci.yml`](.github/workflows/ci.yml) runs two parallel jobs on every push and PR.

| Job | Steps |
|---|---|
| **Web** | lint → 43 tests → production build |
| **API** | prisma generate → typecheck → 69 tests |

Tests target behaviour that would actually break: free-shipping boundaries, cent-accurate totals, cart merge
and variant keying, review aggregation, CORS origins, auth guards, and order transitions. The API suite mocks
Prisma, so it never touches a real database and runs in ~2s.

```bash
npm test                  # web
npm --prefix server test  # api
```

---

## Getting started

**Prerequisites:** Node 20+, and a PostgreSQL connection string ([Neon](https://neon.tech) has a free tier).

```bash
git clone https://github.com/Avan1sh/VampGen.git
cd VampGen
npm install
npm --prefix server install
```

Create `server/.env`:

```ini
DATABASE_URL="postgresql://user:password@host/db?sslmode=require"
PORT=4000
WEB_ORIGIN="http://localhost:3000"
JWT_SECRET="any-long-random-string"
GOOGLE_CLIENT_ID=""            # optional — the button hides itself if unset
```

Create `.env` in the project root:

```ini
VITE_API_URL="http://localhost:4000"
VITE_GOOGLE_CLIENT_ID=""       # optional
VITE_SUPPORT_API_URL=""        # optional — the support chat only answers FAQs if unset
```

Set up the database and start both servers:

```bash
npm --prefix server exec prisma migrate deploy
npm --prefix server run seed     # 4 collections, 9 products, 60 variants
```

```bash
npm --prefix server run dev      # API  → http://localhost:4000
npm run dev                      # web  → http://localhost:3000
```

<details>
<summary>Other scripts</summary>

<br/>

| Command | Purpose |
|---|---|
| `npm run build` | Typecheck + production build |
| `npm run lint` | ESLint |
| `npm run images` | Regenerate AVIF/WebP variants and blur placeholders |
| `npm --prefix server run typecheck` | API typecheck |
| `npm --prefix server run prisma:studio` | Browse the database |
</details>

---

## Deployment

| Piece | Host | Notes |
|---|---|---|
| Web | **Vercel** | Vite build, SPA rewrite — [`vercel.json`](vercel.json) |
| API | **Render** | Blueprint with health check and auto-migrate — [`render.yaml`](render.yaml) |
| Database | **Neon** | Serverless PostgreSQL |

All `VITE_*` variables are inlined at **build** time, so changing them requires a redeploy, not just a restart.

---

## Roadmap

- [x] Catalogue, cart, checkout, orders
- [x] Auth with Google Sign-In
- [x] Reviews with verified-purchase badges
- [x] Server-synced cart & wishlist with guest merge
- [x] Address book + order tracking
- [x] Responsive images (AVIF/WebP + blur-up)
- [x] Test suite + CI
- [ ] Payment gateway (deliberately simulated for now)
- [ ] Admin dashboard for catalogue and fulfilment
- [ ] Transactional email
- [ ] Full WCAG audit

---

<div align="center">

Built by [**Avanish**](https://github.com/Avan1sh) · [MIT](LICENSE)

</div>
