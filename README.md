# Rack & Reset Gaming

Venue booking, food ordering and operations for **Rack & Reset Gaming** — Shop No 2, First Floor,
Sai Dham Marg, Tigaon Road, Sector 86, Faridabad, Haryana 121007. Open 10 AM – 2 AM daily.

React 18 + TypeScript + Vite on Firebase (Auth, Firestore, Cloud Functions, Hosting).
Firebase project: **`tedberry-1`**.

## Quick start

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server on http://localhost:5173 |
| `npm run build` | Type-check then build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Types only, no emit |
| `npm run deploy` | Build, then deploy hosting to `tedberry-1` |

Run without a backend (sample data, nothing written):

```bash
VITE_DEMO=1 npm run dev
```

## Routes

| Path | Who | What |
|---|---|---|
| `/` | Public | Marketing, tables, menu, cart, booking, playable snooker table |
| `/dashboard` | Signed in | Bookings, live orders, profile, loyalty |
| `/admin` | `admin` | Ten-tab owner dashboard (`?tab=bookings` deep-links) |
| `/kitchen` | `kitchen`, `staff`, `admin` | KOT board and the 86 list |
| `/print` | `staff`, `admin` | Receipts, day closing, GST summary |

Roles live in Firestore `roles/{uid}`. Founder emails in `src/lib/constants.ts` (`ADMIN_EMAILS`)
always resolve to `admin` regardless of that document.

## Themes

Three themes change **layout as well as colour**. Switch from the footer on the public site or the
top bar on any dashboard; the choice persists in `localStorage.theme`.

| Theme | Vibe | Notable layout switches |
|---|---|---|
| **Classic Felt** (default) | Dark snooker club, felt green + brass | Sticky top nav · split hero with the game · 3-col tables · side-summary booking · 6-up KPIs · 3-column kitchen |
| **Neon Arcade** | Gaming cafe, navy + cyan + magenta | Left sidebar (bottom bar on mobile) · animated mesh hero, game in its own section · carousel tables · 3-step booking wizard · bento KPIs · 2-column kitchen |
| **Minimal Daylight** | Light hospitality, forest green + sand | Centered nav · stacked hero · list-row tables · magazine menu · accordion booking · single priority-queue kitchen |

Admins set the venue-wide default in **Admin → Settings → Default theme**, stored at
`settings/public.defaultTheme` — a publicly-readable document, since signed-out visitors need it
too. A visitor's own choice wins over the venue default.

See [`docs/THEMES.md`](docs/THEMES.md) for the full token reference and how to add a fourth theme.

## Architecture

```
src/
  app/          App shell, router, Auth + venue-settings providers
  themes/       Theme definitions, provider, token → CSS-variable applier
  components/
    ui/         Theme-aware primitives (Button, Card, Modal, DataTable, …)
    layout/     Shells and navs that branch on theme layout
    marketing/  Public site sections
    admin/      Dashboard tabs and charts
    kitchen/    KOT tickets and columns
  pages/        One file per route
  hooks/        useAuth, useTheme, useBooking, useSnookerGame, Firestore feeds
  lib/          Business logic (pricing, bookings, orders, customers, analytics)
  services/     Firebase init, settings/ops
  types/        Domain types
```

Four rules the codebase holds to:

1. Business logic lives in `src/lib/` — never duplicated inside components.
2. No hardcoded colours in pages or sections; everything reads a theme token.
3. Admin, kitchen, dashboard and print are lazy-loaded — a customer never downloads them.
4. Firestore subscriptions live in hooks and services; components stay presentational.

## Firebase

Unchanged from the previous build and **not to be edited casually**: `firestore.rules`,
`firestore.indexes.json`, and `functions/` (MSG91 WhatsApp notifications for order-ready, booking
confirmations and pre-slot reminders).

`settings/ops` is read by those Cloud Functions. Field names in `src/services/settings.ts` must
keep matching `functions/index.js` — `waEnabled`, `waTemplateOrderReady`, `notifyConfirm`, and so
on. It stays staff-only.

`firestore.rules` gained one block: public read on the new `settings/public` document
(`defaultTheme`, `brandName`). See `docs/MIGRATION.md` for why.

Deploy:

```bash
npm run build
firebase deploy --only hosting --project tedberry-1
```

Hosting serves `dist/` with an SPA rewrite to `/index.html`. Hashed assets are cached for a year;
`index.html` and `sw.js` are not cached.

## Legacy

The original static site is preserved in [`legacy/`](legacy/) for reference. It is not built or
deployed. `docs/MIGRATION.md` maps each old file to its replacement.
