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
| `npm run dev:demo` | Same, on :5175, with sample data and no Firebase — safe for staff rehearsal |
| `npm run build` | Generate SEO routes, type-check, build to `dist/`, then prerender |
| `npm run seo` | Regenerate `seoRoutes.json` and `sitemap.xml` from the activity config |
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
| `/` | Public | Hub — hero with the playable table, live availability per activity, teasers |
| `/snooker` `/pool` `/playstation` `/lounge` | Public | Activity pages, generated from `src/lib/activities.ts` |
| `/food` | Public | Full Bowlman kitchen menu and ordering |
| `/book` | Public | Booking, all activities |
| `/dashboard` | Signed in | Bookings, live orders, profile, loyalty |
| `/admin` | `admin` | Ten-tab owner dashboard (`?tab=bookings` deep-links) |
| `/floor` | `staff`, `admin` | Counter screen — seat walk-ins, take orders, extend, settle |
| `/kitchen` | `kitchen`, `staff`, `admin` | KOT board and the 86 list |
| `/print` | `staff`, `admin` | Receipts, day closing, GST summary |

Roles live in Firestore `roles/{uid}`. Founder emails in `src/lib/constants.ts` (`ADMIN_EMAILS`)
always resolve to `admin` regardless of that document.

## Design system

One theme, built on **Minimal v7**. The palette is the kit's official palette; typography is
Public Sans with Barlow for display. There is no theme switcher and no runtime theme state —
every colour resolves to a CSS custom property defined once in `src/styles/tokens.css`.

See [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) for the palette, type scale, elevation
ladder and the patterns that make a screen look like Minimal.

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

## Authentication

Sign-in is **Google only** right now. Phone + OTP is fully built but hidden behind
`PHONE_SIGN_IN_ENABLED` in `src/lib/constants.ts`, because Firebase's SMS Region Policy does not
currently allow India. Allow **IN** under Authentication → Settings → SMS Region Policy, then
flip that flag to `true` — no other change is needed. There is no email/password path and no
password reset — nothing to forget, and one fewer thing to support over the phone.

| Piece | Where |
|---|---|
| Providers, reCAPTCHA, OTP lifecycle | `src/app/AuthProvider.tsx` |
| Number parsing and formatting | `src/lib/phone.ts` |
| Modal, OTP boxes, error copy | `src/components/marketing/AuthModal.tsx` |

Notes worth keeping in mind:

- Firebase sends the SMS itself and needs an **invisible reCAPTCHA** in the DOM first. The
  verifier is rebuilt for every attempt — Firebase refuses to reuse one that has already failed.
- `signInWithPhoneNumber` can hang rather than reject, so it runs under a 40-second deadline.
- Phone accounts arrive with no name, so new users get one "what should we call you?" step. Google
  accounts skip it.
- A verified number is read-only at booking and on the account page: it is the identity, not a
  contact field.
- Admin access still works through `ADMIN_EMAILS` because both founder addresses are Gmail, so
  Google sign-in supplies the same `token.email` the Firestore rules already check.

- Google sign-in uses a popup, falling back to a redirect when the popup is blocked. In-app
  browsers (WhatsApp, Instagram) block popups routinely, and a lot of traffic arrives that way.

### reCAPTCHA cannot be removed

Firebase will not send an SMS without an app verifier — the raw API answers
`MISSING_CLIENT_IDENTIFIER` if you omit one. The invisible verifier used here is the
lowest-friction option available: no checkbox and no image puzzle unless Google decides the
request looks automated.

If you genuinely want reCAPTCHA gone, the only route is to stop using Firebase for SMS and issue
OTPs through **MSG91** instead — which is already wired up for WhatsApp. That means a Cloud
Function that generates and stores a hashed code with a TTL, verifies it, and mints a Firebase
custom token. It removes reCAPTCHA and the per-SMS Firebase charge, but you then own the rate
limiting and brute-force protection that Firebase currently does for you.

### Testing without reCAPTCHA

For local testing against a console-registered test number:

```bash
VITE_AUTH_TEST=1 npm run dev
```

This sets `appVerificationDisabledForTesting`, so no reCAPTCHA loads. It is double-guarded on
`import.meta.env.DEV`, and verified absent from production bundles. It only works for numbers
listed under **Authentication → Sign-in method → Phone → Phone numbers for testing** — a real
number returns `CAPTCHA_CHECK_FAILED … MALFORMED`.

Phone auth bills per SMS beyond the free tier, so keep an eye on it if signups spike.

## Booking

Questions are asked in the order that keeps the form valid: **activity → day →
duration → time**. Duration comes before time because it decides which start times can
exist at all, so every enabled slot is genuinely bookable and there is no post-hoc warning.

`useAvailability` reads the whole venue's day in one query (`where("date","==",d)` on
`slots`), so switching activity or comparing tables costs nothing and each slot can show how
many tables are free. The table is auto-assigned; `TablePicker` is the escape hatch.

## Hero visuals

Each activity page renders its own canvas, chosen by `media` in the activity config:

| `media` | Pages | What it is |
|---|---|---|
| `cue` | `/snooker`, `/pool` | The playable snooker table (`useSnookerGame`) |
| `pong` | `/playstation` | Playable Pong on a console screen (`usePongGame`) |
| `lounge` | `/lounge` | Ambient scene — lamp, steam, dust (`useLoungeScene`) |

The lounge scene is canvas rather than a GIF: it stays crisp at any size, costs a couple of
kilobytes instead of several megabytes, and renders a single composed frame under
`prefers-reduced-motion` instead of looping.

The Pong opponent is tuned by simulation rather than by eye. A paddle that tracks perfectly
never misses, which makes rallies endless and the game unwinnable — so it re-aims with a random
error each time the ball turns towards it. `AI_SPEED` and `AI_ERROR` are set so it returns
roughly four balls in five.

## Domain

The canonical origin is **`https://www.rackresetgaming.com`**, defined once as `SITE_ORIGIN` in
`src/lib/constants.ts`. The build reads it from there, so canonicals, OG tags, JSON-LD,
`sitemap.xml` and `robots.txt` cannot drift apart — change that one line and `npm run build`
propagates it everywhere.

`authDomain` in `src/services/firebase.ts` stays `tedberry-1.firebaseapp.com`. That is the
Firebase auth handler, not the site address, and changing it breaks sign-in.

## The counter

`/floor` is the staff screen for anyone who did not book online. It is deliberately its own
route so the counter device can sit on it all evening, and **every action is one tap from a
table** — nothing behind a tab or a second screen.

| Action | What it does |
|---|---|
| Tap a free table | Seats a walk-in, starting now. No date picker — that is the point. Name and mobile are required: without them the bill cannot be sent anywhere. |
| Tap a table in play | Running bill, then Add food · +1 hour · Settle |
| Add food | Search-first order pad → `createOrder` → appears on the kitchen board |
| +1 hour | Extends in place, refusing if someone has the table booked next |
| Settle | Records cash / UPI / card, stamps totals, frees the slot |
| Counter sale | Food with no table — an order with `bookingId: null` |
| Settled tonight | Closed tabs, searchable by name/mobile/code, with Receipt and WhatsApp |

### The bill link

Settling a tab fires `onBookingSettled`, which mints a 32-hex token, stores it on the booking with
an expiry, and WhatsApps the customer their total plus `https://www.rackresetgaming.com/r/{token}`.
Hosting rewrites `/r/**` to the `receipt` function, so the customer gets a link on the venue's own
domain and a page that needs no login — the token is the only credential, and it names exactly one
bill.

| Setting (Admin → Settings) | Default | Meaning |
|---|---|---|
| Receipt template | — | MSG91 template: `{{1}}` name, `{{2}}` total, `{{3}}` table, `{{4}}` link |
| Bill link expires after | 7 days | Hard expiry regardless of views |
| Bill link opens allowed | 0 | 0 = unlimited until expiry; 1 = single-use |
| Receipts (toggle) | off | Master switch for the automatic send |

**Link previews never burn a view.** WhatsApp fetches a URL to build its preview card before the
customer has touched it, so a naive single-use link would be dead on arrival. `isPrefetch()` serves
those requests the page but does not count them.

**The link does not depend on MSG91.** The counter mints the token when it settles the tab, so
`/r/{token}` works as soon as the `receipt` function is deployed — the manager sends it by hand from
the WhatsApp button, which now includes it. `onBookingSettled` only automates that send, and only it
needs the secret:

```bash
firebase deploy --only functions:receipt          # link only — no secret, no MSG91
firebase deploy --only functions                  # adds the automatic send
```

The automatic send additionally needs: Blaze, the Secret Manager API enabled,
`firebase functions:secrets:set MSG91_AUTHKEY`, an approved MSG91 template with a URL body
parameter, `waEnabled: true`, and the Receipts toggle on.

### Sending the bill

`/print?booking={id}` has **Send on WhatsApp** and **Share/Save bill image** beside Print, plus
editable name and mobile — older walk-ins were seated before those were compulsory, and a bill with
no number cannot be sent. Saving writes them back to the booking, so the printed bill, the image
and the message all agree. WhatsApp links cannot carry an
attachment, so `src/lib/receipt.ts` covers both cases: where the browser supports file sharing
(`navigator.share` with files — Android Chrome, iOS Safari) the picture of the bill can go as a
PNG drawn on a canvas; everywhere else that button saves the PNG instead. WhatsApp itself is a
plain `<a href="wa.me/...">` carrying the itemised bill as text — never a scripted `window.open`,
which popup blockers swallow, and never the OS share sheet, which on a desktop contains no
WhatsApp at all. The image is
built when the page loads rather than on click, because Safari drops the user-gesture permission
across an `await`. Every WhatsApp send in the app — print page, table sheet, settled strip —
uses the same `receiptText`, so the wording cannot drift.

Kitchen logins are deliberately excluded: the counter shows money and writes bookings, both of
which `firestore.rules` gates on `isStaff()`, and kitchen is a peer of staff rather than a
subset. Letting them in would give them a permanently empty screen.

Three things worth knowing:

- **The trading day is not the calendar day.** The venue runs to 2 am, so the counter works in
  `venueDayStr()` — between midnight and opening, that is still yesterday. Using the calendar
  date would blank the floor at 00:01 with four tables still in play.
- **A session that runs out does not disappear.** Once the booked time is spent the table stays
  on the floor marked *over by N min* and counts in the "to settle" stat, because it still holds
  the money. Only settling clears it.

- **Walk-ins build history without an account.** If the manager types a mobile, the visit is
  written to `customers/{10-digit-number}`. Signed-in customers still key on `uid`, so these are
  separate records — merging them would need a deliberate migration.
- **Settling does not hide the customer.** A closed tab drops off the table grid but stays in the
  "settled tonight" strip beneath it, with the night's takings split by cash / UPI / card. The
  receipt lives at `/print?booking={id}` forever, so it can be reprinted or re-sent long after
  the table has been given to somebody else.
- **Only one sheet is open at a time.** Add-food replaces the table sheet and returns to it on
  close; stacking two modals means two overlays, two focus traps and two scroll locks fighting.

## SEO

The app is a client-rendered SPA, so `npm run build` finishes by writing a real HTML file per
public route (`scripts/prerender.mjs`) with that route's own title, description, canonical, OG
tags and JSON-LD. This is what makes WhatsApp and Facebook link previews correct — they never
run JavaScript. Route metadata is generated from `src/lib/activities.ts`, so it cannot drift
from the routes the app renders.

## Firebase

Unchanged from the previous build and **not to be edited casually**: `firestore.rules`,
`firestore.indexes.json`, and `functions/` (MSG91 WhatsApp notifications for order-ready, booking
confirmations and pre-slot reminders).

`settings/ops` is read by those Cloud Functions. Field names in `src/services/settings.ts` must
keep matching `functions/index.js` — `waEnabled`, `waTemplateOrderReady`, `notifyConfirm`, and so
on. It stays staff-only.

`firestore.rules` gained one block: public read on the new `settings/public` document
(`brandName`). See `docs/MIGRATION.md` for why.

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
