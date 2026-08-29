# Rack & Reset Gaming — React Migration & Multi-Theme Spec

> **Version:** 1.0  
> **Project:** Rack & Reset Gaming (`club147-deploy/`)  
> **Firebase project:** `tedberry-1`  
> **Purpose:** Migrate static HTML app to React with 3 switchable themes that change layout and design across public site and internal dashboards.

---

## Table of contents

1. [Executive summary](#executive-summary)
2. [Current state](#current-state)
3. [Goals & non-goals](#goals--non-goals)
4. [Tech stack](#tech-stack)
5. [Architecture](#architecture)
6. [Theme system](#theme-system)
7. [Theme definitions](#theme-definitions)
8. [Routes & pages](#routes--pages)
9. [Component design system](#component-design-system)
10. [Firebase integration](#firebase-integration)
11. [PWA & deployment](#pwa--deployment)
12. [Quality requirements](#quality-requirements)
13. [Migration phases](#migration-phases)
14. [Acceptance criteria](#acceptance-criteria)
15. [Constraints](#constraints)
16. [Deliverables](#deliverables)
17. [Reference files](#reference-files)

---

## Executive summary

Convert the existing **static HTML + vanilla JS + Firebase** venue management application into a **production-ready React + TypeScript** application. The new app must preserve all current business functionality while delivering a **more polished, modern UI**.

A core requirement is a **theme system with 3 distinct themes**. Each theme must change **both visual design and layout patterns** — not just colors — across:

- Public marketing/booking website
- Owner admin dashboard
- Kitchen KOT display
- Customer account dashboard

The default theme (**Classic Felt**) should match and improve upon the current snooker-club aesthetic.

---

## Current state

### Business context

| Field | Value |
|-------|-------|
| **Venue** | Rack & Reset Gaming |
| **Location** | Shop No 2, First Floor, Sai Dham Marg, Tigaon Road, Sector 86, Faridabad, Haryana 121007 |
| **Phone** | +91 78383 29347 |
| **Hours** | 10:00 AM – 2:00 AM, seven days a week |
| **Services** | Snooker, pool, PlayStation, Atmosphere lounge, Bowlman kitchen |

### Current stack

| Layer | Technology |
|-------|------------|
| Frontend | Static HTML/CSS/JS in `public/` |
| Shared logic | `public/club147.js` (ES modules) |
| Backend | Firebase Auth, Cloud Firestore |
| Functions | Cloud Functions — MSG91 WhatsApp notifications (`functions/`) |
| Hosting | Firebase Hosting |
| PWA | `manifest.json`, `sw.js` |

### Current pages

| Route | File | Lines (approx) | Purpose |
|-------|------|----------------|---------|
| `/` | `public/index.html` | ~1336 | Public site: hero, snooker game, tables, menu, cart, booking, auth |
| `/admin` | `public/admin.html` | ~1973 | Owner dashboard: KPIs, bookings, orders, floor, customers, users, resources, menu, ops, settings |
| `/kitchen` | `public/kitchen.html` | ~500 | Kitchen KOT board: New / Preparing / Ready |
| `/dashboard` | `public/dashboard.html` | ~418 | Customer account: profile, bookings, orders, loyalty |
| `/print` | `public/print.html` | ~266 | Printable receipts, day closing, GST reports |
| Shared | `public/club147.js` | ~634 | Firebase config, pricing, roles, orders, loyalty helpers |
| PWA | `public/manifest.json`, `public/sw.js` | — | Installable PWA |

### Current design (Classic Felt baseline)

**Aesthetic:** Dark premium snooker hall / club lounge

**Color tokens:**

```css
--room: #0B100D;        /* near-black green background */
--surface: #141B16;
--card: #1A231C;
--card2: #202B22;
--line: #2A3630;
--felt: #1E7A4E;         /* snooker table green */
--felt-deep: #125233;
--wood: #4A2E1B;
--chalk: #EFE9D8;        /* primary text */
--muted: #93A498;
--brass: #CBA45C;        /* accent gold */
--brass-soft: #E8D5A4;
--red: #CE4B33;
--amber: #D89B3D;
--ok: #57B87F;
```

**Typography:**

| Role | Font |
|------|------|
| Display / headlines | Young Serif |
| UI / body | Schibsted Grotesk |
| Labels / numbers | Spline Sans Mono |

**UI patterns:** Rounded cards, pill tabs/chips, sticky blurred nav, gradient buttons, monospace KPIs, radial green background glow.

### User roles

| Role | Access |
|------|--------|
| `customer` | Public site, own dashboard |
| `kitchen` | Kitchen board |
| `staff` | Kitchen + limited staff areas |
| `admin` | Full admin dashboard (+ founder email allowlist) |

Roles stored in Firestore `roles/{uid}`. Founder emails hardcoded in `club147.js` (`ADMIN_EMAILS`).

---

## Goals & non-goals

### Goals

- [ ] Migrate all pages and features to React + TypeScript
- [ ] Implement 3 themes with layout + design differences
- [ ] Improve visual polish and responsive UX
- [ ] Preserve Firebase backend (Firestore schema, rules, Cloud Functions)
- [ ] Maintain PWA support and SEO
- [ ] Keep demo/offline mode for admin preview
- [ ] Preserve playable snooker canvas in hero

### Non-goals

- Rewriting Cloud Functions or Firestore rules (unless strictly required)
- Adding payment gateway integration (future phase)
- Multi-venue / white-label support (future)
- Native mobile apps

---

## Tech stack

| Category | Choice | Notes |
|----------|--------|-------|
| Framework | React 18+ | Functional components + hooks |
| Language | TypeScript | Strict mode |
| Build tool | Vite | Fast dev, optimized production build |
| Routing | React Router v6+ | SPA with clean URLs |
| Styling | Tailwind CSS **or** CSS Modules + CSS variables | Theme tokens via custom properties |
| Firebase | Firebase JS SDK v10+ | Modular imports |
| State | React Context + hooks | TanStack Query optional for Firestore |
| Forms | React Hook Form + Zod | Booking, admin forms |
| PWA | vite-plugin-pwa | Service worker + manifest |
| Deploy | Firebase Hosting | Serve `dist/` |

**Avoid:** Create React App, heavy UI kits that block custom theming (Material UI default look), Redux unless justified.

---

## Architecture

### Proposed folder structure

```
club147-deploy/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers.tsx          # Auth, Theme, Firebase providers
│   ├── themes/
│   │   ├── index.ts
│   │   ├── ThemeProvider.tsx
│   │   ├── types.ts
│   │   ├── classic.ts             # Theme 1
│   │   ├── neon.ts                # Theme 2
│   │   └── minimal.ts             # Theme 3
│   ├── components/
│   │   ├── ui/                    # Button, Card, Chip, KPI, Modal, etc.
│   │   ├── layout/                # Nav, Footer, Sidebar, Topbar, AppShell
│   │   ├── marketing/             # Hero, TableCard, MenuGrid, BookingPanel
│   │   ├── admin/                 # Dashboard panels, charts, tables
│   │   └── kitchen/               # TicketColumn, TicketCard
│   ├── pages/
│   │   ├── HomePage.tsx
│   │   ├── AdminPage.tsx
│   │   ├── KitchenPage.tsx
│   │   ├── DashboardPage.tsx
│   │   └── PrintPage.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useTheme.ts
│   │   ├── useBookings.ts
│   │   └── useSnookerGame.ts
│   ├── lib/                       # Migrated club147.js (typed)
│   │   ├── pricing.ts
│   │   ├── roles.ts
│   │   ├── orders.ts
│   │   ├── bookings.ts
│   │   └── formatters.ts
│   ├── services/
│   │   ├── firebase.ts
│   │   └── firestore.ts
│   └── types/
│       ├── booking.ts
│       ├── order.ts
│       ├── resource.ts
│       └── menu.ts
├── functions/                     # Keep unchanged
├── public/                        # Static assets (icons, robots.txt)
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── package.json
├── vite.config.ts
└── README.md
```

### Key architectural rules

1. **Business logic lives in `src/lib/`** — not duplicated in components
2. **Components read theme tokens** — no hardcoded colors in page files
3. **Route-level code splitting** — lazy load admin, kitchen, print routes
4. **Layout components switch per theme** — same data, different structure
5. **Firestore subscriptions in hooks/services** — components stay presentational

---

## Theme system

### Requirements

Theme switching must:

- Apply instantly without page reload
- Change **layout patterns** and **design tokens**
- Persist user choice in `localStorage` (`theme: "classic" | "neon" | "minimal"`)
- Support venue-wide default theme from Firestore `settings/ops.defaultTheme`
- Update PWA `theme-color` meta tag dynamically
- Work on public site, admin, kitchen, and customer dashboard

### Theme definition interface

```typescript
interface ThemeDefinition {
  id: "classic" | "neon" | "minimal";
  name: string;
  description: string;

  tokens: {
    colors: {
      background: string;
      surface: string;
      card: string;
      cardAlt: string;
      border: string;
      text: string;
      textMuted: string;
      primary: string;
      primaryDeep: string;
      accent: string;
      accentSoft: string;
      success: string;
      warning: string;
      danger: string;
      wood?: string;
    };
    fonts: {
      display: string;
      ui: string;
      mono: string;
    };
    radius: {
      sm: string;
      md: string;
      lg: string;
      full: string;
    };
    shadows: {
      sm: string;
      md: string;
      lg: string;
      glow?: string;
    };
    spacing: {
      page: string;
      section: string;
      card: string;
    };
  };

  layout: {
    // Public site
    publicNav: "sticky-top" | "sidebar-left" | "centered-minimal";
    hero: "split-grid" | "full-bleed-gradient" | "centered-stack";
    tableCards: "grid-3" | "carousel" | "list-rows";
    menu: "grid-cards" | "compact-list" | "magazine";
    booking: "side-summary" | "step-wizard" | "inline-accordion";

    // Dashboards
    adminNav: "top-tabs" | "left-sidebar" | "compact-top-chips";
    adminKPI: "grid-6" | "bento-4" | "strip-scroll";
    kitchenBoard: "3-column" | "2-column-wide" | "single-queue";

    density: "comfortable" | "compact" | "spacious";
  };
}
```

### ThemeProvider API

```typescript
// Usage
const { theme, themeId, setTheme, themes } = useTheme();

// ThemeSwitcher component shows preview swatches
<ThemeSwitcher />
```

### Theme switcher placement

| Surface | Location |
|---------|----------|
| Public site | Footer or nav settings icon |
| Admin | Settings tab → "Default theme" + live preview |
| Kitchen | Minimal — inherits admin default or local override |
| Customer dashboard | Footer link or profile settings |

---

## Theme definitions

### Theme 1 — Classic Felt (default)

**ID:** `classic`  
**Vibe:** Premium snooker club, dark lounge, brass accents  
**Target audience:** Existing brand identity, upscale cue sports venue

| Aspect | Specification |
|--------|---------------|
| Base | Dark green-black `#0B100D` |
| Primary | Snooker felt green gradient |
| Accent | Brass gold `#CBA45C` |
| Fonts | Young Serif, Schibsted Grotesk, Spline Sans Mono |
| Public nav | Sticky top with blur |
| Hero | Split grid — copy left, playable snooker canvas right |
| Tables | 3-column responsive grid |
| Menu | 3-column card grid with category pills |
| Booking | Two-column — form left, live summary right |
| Admin nav | Top pill tabs |
| Admin KPIs | 6-column grid |
| Kitchen | 3-column board (New \| Preparing \| Ready) |

**Improvements over current static site:**

- Consistent spacing scale
- Skeleton loaders for Firestore data
- Smoother hover/focus transitions
- Better mobile booking UX
- Accessible contrast and keyboard navigation

---

### Theme 2 — Neon Arcade

**ID:** `neon`  
**Vibe:** Gaming cafe / arcade — bold, energetic, PlayStation-forward  
**Target audience:** Younger gaming crowd, late-night energy

| Aspect | Specification |
|--------|---------------|
| Base | Deep navy `#0A0E1A` / black |
| Primary | Electric cyan `#00E5FF` |
| Secondary | Magenta `#FF006E` |
| Accent | Neon green `#39FF14` for CTAs |
| Fonts | Orbitron or Space Grotesk (display), Inter (UI), JetBrains Mono |
| Public nav | Left sidebar on desktop, bottom bar on mobile |
| Hero | Full-bleed animated gradient mesh, no side-by-side game (game in "Play" section below) |
| Tables | Horizontal scroll carousel with glow borders |
| Menu | Compact list rows, large category tabs at top |
| Booking | 3-step wizard: Pick resource → Choose time → Confirm & pay summary |
| Admin nav | Left sidebar with icons |
| Admin KPIs | Bento-style 4 large tiles |
| Kitchen | 2-column: New+Prep (wide) \| Ready |

**Motion:**

- Subtle glow pulse on primary buttons
- Card hover lift + border glow
- Status badge color transitions
- Optional particle background on hero (performance-safe)

---

### Theme 3 — Minimal Daylight

**ID:** `minimal`  
**Vibe:** Clean modern hospitality — light, airy, trustworthy  
**Target audience:** Casual diners, families, daytime bookings

| Aspect | Specification |
|--------|---------------|
| Base | Off-white `#FAFAF8` |
| Surface | Soft gray `#F0F0EB` |
| Primary | Forest green `#2D6A4F` |
| Accent | Warm sand `#D4A574` |
| Text | Charcoal `#1A1A1A` |
| Fonts | Fraunces or DM Serif Display (display), DM Sans (UI), IBM Plex Mono |
| Public nav | Centered minimal — logo center, links below |
| Hero | Centered stacked — headline, sub, CTAs, hero image/illustration placeholder |
| Tables | Vertical list rows with inline "Book" button |
| Menu | Magazine 2-column layout with image placeholders |
| Booking | Single scroll page with accordion sections |
| Admin nav | Compact top chips |
| Admin KPIs | 4-tile bento grid |
| Kitchen | Single priority queue sorted by wait time; swipe actions on mobile |

**Notes:**

- Dashboard backgrounds use `#F5F5F0` — not pure white
- Print views always use light print stylesheet regardless of active theme
- Dark mode not required for this theme

---

## Routes & pages

### Route map

| Path | Component | Auth | Description |
|------|-----------|------|-------------|
| `/` | `HomePage` | Public | Marketing + booking + menu |
| `/dashboard` | `DashboardPage` | Customer | Account, bookings, orders |
| `/admin` | `AdminPage` | Admin | Owner dashboard (tabbed) |
| `/admin/*` | Admin sub-routes | Admin | Optional nested routes per tab |
| `/kitchen` | `KitchenPage` | Kitchen/Staff/Admin | KOT display board |
| `/print` | `PrintPage` | Admin/Staff | Receipts, reports |

### HomePage (`/`) — feature checklist

- [ ] SEO meta tags (title, description, OG, Twitter)
- [ ] JSON-LD `EntertainmentBusiness` schema
- [ ] Sticky navigation (phone, login, account chip)
- [ ] Hero section with playable snooker canvas
- [ ] Resource/table cards (Firestore + fallbacks)
- [ ] Facilities section
- [ ] Menu: categories, veg badges, variants, add to cart
- [ ] Cart FAB + bottom drawer
- [ ] Booking: table, date, slots, duration, guests (lounge), discounts, food pre-order
- [ ] Auth modal (email/password sign up & login)
- [ ] Real-time order status banner
- [ ] Order-while-playing overlay
- [ ] Footer with address, hours, links
- [ ] Demo mode banner when Firebase unavailable

### AdminPage (`/admin`) — tab checklist

| Tab | Features |
|-----|----------|
| Overview | KPIs, revenue chart, heatmap, date range, compare period, report links |
| Bookings | List, filters, new booking modal, cancel, status updates |
| Food orders | Order queue, status management |
| Live floor | Real-time table/station occupancy |
| Customers | Directory, spend, visit count |
| Users & roles | Assign kitchen/staff/admin roles |
| Resources | CRUD tables/stations, rates, min/max hours |
| Menu | CRUD items, 86 toggle, kitchen station assignment |
| Ops | Venue hours, contact, operational settings |
| Settings | MSG91 template IDs, **default theme selector**, notification prefs |

### KitchenPage (`/kitchen`) — feature checklist

- [ ] Role-gated login screen
- [ ] Access denied screen for wrong role
- [ ] 3-column (or theme-adaptive) KOT board
- [ ] Real-time Firestore order subscription
- [ ] Station filter chips
- [ ] Sound toggle for new ticket alerts
- [ ] 86 menu management panel
- [ ] Ticket cards with late/very-late visual states
- [ ] Status transition buttons (New → Prep → Ready → Served)
- [ ] Staff nav link to admin (admin only)
- [ ] Today's stats (open, done, items out)

### DashboardPage (`/dashboard`) — feature checklist

- [ ] Customer login gate
- [ ] Profile display and edit
- [ ] Booking history with status
- [ ] Active order tracking
- [ ] Cancel booking (within `canCancelBooking` rules)
- [ ] Loyalty credits display and redemption
- [ ] WhatsApp notification preference

### PrintPage (`/print`) — feature checklist

- [ ] Receipt print view
- [ ] Day closing report
- [ ] GST summary report
- [ ] Print-optimized CSS (`@media print`)
- [ ] Light theme always (independent of app theme)

---

## Component design system

### UI primitives (theme-aware)

| Component | Variants |
|-----------|----------|
| `Button` | primary, ghost, brass/accent, danger, tiny, disabled |
| `Card` | default, elevated, interactive |
| `KPI` | label, value, delta, subtext |
| `StatusBadge` | ok, warn, bad, neutral |
| `Chip` | filter, toggle, active state |
| `Tab` | horizontal pills |
| `Modal` | centered overlay |
| `Drawer` | bottom sheet (mobile cart) |
| `EmptyState` | icon, message, action |
| `DataTable` | sortable admin lists |
| `ThemeSwitcher` | dropdown with color swatch previews |
| `AppShell` | marketing vs dashboard layout wrapper |

### Layout components

| Component | Purpose |
|-----------|---------|
| `MarketingLayout` | Public site shell — nav, footer, theme-aware |
| `DashboardLayout` | Admin/customer shell — topbar/sidebar per theme |
| `KitchenLayout` | Full-screen KOT layout |
| `PublicNav` | Theme-variant navigation |
| `AdminNav` | Theme-variant admin navigation |
| `Footer` | Venue info, theme switcher |

---

## Firebase integration

### Do not change (unless documented)

- Firestore collections and document shapes
- `firestore.rules`
- `firestore.indexes.json`
- Cloud Functions in `functions/`
- Firebase project `tedberry-1`

### Firebase config (from `club147.js`)

```typescript
export const firebaseConfig = {
  apiKey: "AIzaSyDAJ2WgIaGF0d2VxawtAOxTI-h2oYEALGE",
  authDomain: "tedberry-1.firebaseapp.com",
  projectId: "tedberry-1",
  storageBucket: "tedberry-1.firebasestorage.app",
  messagingSenderId: "204715430302",
  appId: "1:204715430302:web:9af2547d68e4d134a7c68f",
};
```

### Migrate from `club147.js`

All exports must become typed TypeScript modules:

| Module | Exports |
|--------|---------|
| `lib/constants.ts` | `ADMIN_EMAILS`, `FALLBACK_RESOURCES`, `FALLBACK_RATE_RULES`, hours constants |
| `lib/formatters.ts` | `pad`, `inr`, `esc`, `fmtH`, `todayStr`, `shiftDate` |
| `lib/roles.ts` | `getUserRole`, `setUserRole`, `isAdminEmail`, `ensureUserDirectory` |
| `lib/resources.ts` | `loadResources`, `normalizeResource`, `activeResources`, `tableCharge` |
| `lib/orders.ts` | `createOrder`, `nextKot`, `cartToOrderItems`, `orderAmounts` |
| `lib/bookings.ts` | `cancelBooking`, `canCancelBooking`, `billLinesFromBooking` |
| `lib/customers.ts` | `syncCustomerProfile`, `redeemLoyaltyCredit`, `upsertCustomerFromBooking` |

### New Firestore field (Settings)

Add to `settings/ops`:

```json
{
  "defaultTheme": "classic",
  "brandName": "Rack & Reset Gaming"
}
```

### Cloud Functions (context only — do not modify)

WhatsApp notifications via MSG91:

- `onOrderReady` — order status → ready
- `onBookingConfirmed` — booking confirmed
- `bookingReminders` — scheduled ~1 hr before start

---

## PWA & deployment

### Vite PWA config

- Generate service worker via `vite-plugin-pwa`
- Include icons: `icon-192.png`, `icon-512.png`
- Dynamic `theme_color` based on active theme
- `start_url: "/"`, `display: "standalone"`

### Updated `firebase.json`

```json
{
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "functions": [
    {
      "source": "functions",
      "codebase": "default"
    }
  ],
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      { "source": "**", "destination": "/index.html" }
    ]
  }
}
```

### Build & deploy commands

```bash
npm run dev          # Local development
npm run build        # Production build → dist/
firebase deploy --only hosting --project tedberry-1
firebase deploy --only hosting,firestore --project tedberry-1
```

### Static assets to preserve

- `public/icon-192.png`, `public/icon-512.png`
- `public/robots.txt`
- `public/sitemap.xml`

---

## Quality requirements

### Responsive breakpoints

| Breakpoint | Target |
|------------|--------|
| Mobile | < 640px — primary customer experience |
| Tablet | 640–1024px — kitchen board optimized |
| Desktop | > 1024px — admin analytics |

### Performance

- Lighthouse Performance score ≥ 90 on public homepage
- Code-split admin, kitchen, print routes
- Lazy load snooker canvas and charts
- Firestore listeners cleaned up on unmount

### Accessibility

- WCAG AA contrast per theme
- Keyboard navigation for modals, tabs, booking flow
- ARIA labels on interactive elements
- Focus visible states using theme accent color

### Locale

- Currency: ₹ (INR) via `Intl` or existing `inr()` helper
- Locale: `en-IN`
- Timezone: IST
- Venue hours: 10 AM – 2 AM (handles `CLOSE_H = 26`)

### Error handling

- Toast notifications for user-facing errors
- Graceful Firebase offline degradation
- Demo mode with simulated data when Firebase unavailable

---

## Migration phases

### Phase 1 — Foundation (Week 1)

- [ ] Scaffold Vite + React + TypeScript project
- [ ] Configure Tailwind or CSS variable system
- [ ] Firebase initialization and auth context
- [ ] Theme system: types, provider, Classic theme tokens
- [ ] Shared UI components (Button, Card, Chip, etc.)
- [ ] React Router with layout shells
- [ ] Migrate `club147.js` to typed `src/lib/`

### Phase 2 — Public site (Week 2)

- [ ] HomePage with Classic theme layout
- [ ] Port snooker canvas to `useSnookerGame` hook
- [ ] Table cards, facilities, menu grid
- [ ] Cart FAB + drawer
- [ ] Full booking flow
- [ ] Auth modal
- [ ] Order status banner
- [ ] SEO meta + JSON-LD

### Phase 3 — Dashboards (Week 3)

- [ ] AdminPage — all 9 tabs
- [ ] KitchenPage — KOT board
- [ ] DashboardPage — customer account
- [ ] PrintPage — receipts and reports
- [ ] Role-based route guards

### Phase 4 — Themes 2 & 3 (Week 4)

- [ ] Neon Arcade theme — tokens + layout variants
- [ ] Minimal Daylight theme — tokens + layout variants
- [ ] ThemeSwitcher component
- [ ] Firestore default theme in Settings
- [ ] Layout component branching per theme
- [ ] Animation polish (Framer Motion optional)

### Phase 5 — Deploy & QA (Week 5)

- [ ] PWA configuration
- [ ] Firebase Hosting deploy
- [ ] Cross-theme smoke test all routes
- [ ] Role-based access test (customer, kitchen, staff, admin)
- [ ] Mobile + tablet QA
- [ ] Update README

---

## Acceptance criteria

### Functional

- [ ] All booking flows work (all resource types including lounge guests)
- [ ] Menu cart and food ordering works
- [ ] Admin CRUD for resources, menu, bookings, users
- [ ] Kitchen board real-time updates
- [ ] Customer dashboard shows bookings and orders
- [ ] Print views generate correctly
- [ ] Role guards enforce access
- [ ] Demo mode works without Firebase
- [ ] WhatsApp notifications still trigger (Cloud Functions unchanged)

### Theming

- [ ] 3 themes switch live without page reload
- [ ] Each theme has visibly different layout (not color-only)
- [ ] Theme persists in localStorage
- [ ] Admin can set default theme in Settings
- [ ] PWA theme-color updates per theme

### Quality

- [ ] Mobile-responsive on all pages
- [ ] Kitchen usable on tablet landscape
- [ ] No console errors in production build
- [ ] `npm run build` succeeds
- [ ] Firebase deploy succeeds

---

## Constraints

| Rule | Reason |
|------|--------|
| Do not change Firestore schema without documentation | Production data |
| Do not remove snooker canvas game | Brand differentiator |
| Do not use Create React App | Deprecated; use Vite |
| Do not over-engineer state (no Redux by default) | Maintainability |
| Do not hardcode colors in page components | Theme system |
| Keep bundle size reasonable | Mobile performance |
| Match existing branding and venue details | Business continuity |

---

## Deliverables

1. **React source code** in `src/` with full TypeScript coverage
2. **Updated config:** `package.json`, `vite.config.ts`, `firebase.json`, `tsconfig.json`
3. **Theme documentation:** token reference per theme
4. **Migration map:** old HTML file → new React route/component mapping
5. **Updated README:** dev setup, build, deploy, theme switching guide
6. **Working Firebase deploy** to `tedberry-1`

---

## Reference files

Read these before starting implementation:

| File | Why |
|------|-----|
| `public/index.html` | Public UI, inline CSS, booking/menu/game logic |
| `public/admin.html` | Admin panels, analytics, all CRUD |
| `public/kitchen.html` | KOT board, ticket rendering |
| `public/dashboard.html` | Customer account |
| `public/club147.js` | All shared business logic — migrate to `src/lib/` |
| `public/print.html` | Print layouts |
| `functions/index.js` | Notification triggers (context only) |
| `firebase.json` | Hosting and deploy config |
| `firestore.rules` | Security rules |
| `firestore.indexes.json` | Query indexes |
| `README.md` | Current project overview |

---

## Appendix A — Old → new file mapping

| Current | New |
|---------|-----|
| `public/index.html` | `src/pages/HomePage.tsx` + marketing components |
| `public/admin.html` | `src/pages/AdminPage.tsx` + `src/components/admin/*` |
| `public/kitchen.html` | `src/pages/KitchenPage.tsx` + `src/components/kitchen/*` |
| `public/dashboard.html` | `src/pages/DashboardPage.tsx` |
| `public/print.html` | `src/pages/PrintPage.tsx` |
| `public/club147.js` | `src/lib/*` + `src/services/*` |
| Inline `<style>` blocks | Theme tokens + component CSS/Tailwind |
| Inline `<script>` blocks | React hooks + page logic |

---

## Appendix B — Google search terms for design inspiration

**Website templates:**

- snooker billiards club website template dark
- gaming cafe lounge website template
- entertainment venue booking website dark green

**UI inspiration:**

- billiards club website UI dark
- gaming lounge booking app design
- premium hospitality dark green gold UI

**Theme 2 (Neon):**

- gaming cafe neon website UI
- arcade dark cyan magenta UI design

**Theme 3 (Minimal):**

- modern restaurant booking website light
- hospitality minimal green website template

---

*End of spec.*
