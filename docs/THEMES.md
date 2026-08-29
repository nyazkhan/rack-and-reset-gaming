# Theme reference

Three themes, each changing **layout patterns and design tokens**. A switch repaints instantly —
no reload, no rebuild — because every colour, font, radius, shadow and spacing value in the CSS
resolves to a custom property that `applyTheme()` writes onto `:root`.

## How it works

```
src/themes/types.ts        ThemeDefinition — tokens + layout switches
src/themes/classic.ts      Theme 1
src/themes/neon.ts         Theme 2
src/themes/minimal.ts      Theme 3
src/themes/applyTheme.ts   Writes tokens to :root, stamps data-theme / data-density,
                           updates the PWA theme-color meta tag
src/themes/ThemeProvider.tsx  User choice (localStorage) over venue default (Firestore)
src/hooks/useTheme.ts      const { theme, themeId, themes, setTheme } = useTheme()
```

Precedence: **user choice → venue default (`settings/public.defaultTheme`) → `classic`**.

Components branch on `theme.layout.*`, which is a union of string literals, so adding a layout
variant is a compile error everywhere it must be handled.

## Design tokens

| Token | CSS variable | Classic Felt | Neon Arcade | Minimal Daylight |
|---|---|---|---|---|
| background | `--bg` | `#0B100D` | `#0A0E1A` | `#FAFAF8` |
| surface | `--surface` | `#141B16` | `#101627` | `#F0F0EB` |
| card | `--card` | `#1A231C` | `#141C31` | `#FFFFFF` |
| cardAlt | `--card-alt` | `#202B22` | `#1B2440` | `#F5F5F0` |
| border | `--line` | `#2A3630` | `#27324F` | `#E0E0D8` |
| text | `--text` | `#EFE9D8` | `#EAF2FF` | `#1A1A1A` |
| textMuted | `--muted` | `#93A498` | `#8494B5` | `#6B6B63` |
| primary | `--primary` | `#1E7A4E` | `#00E5FF` | `#2D6A4F` |
| primaryDeep | `--primary-deep` | `#125233` | `#0090B8` | `#1B4332` |
| accent | `--accent` | `#CBA45C` | `#FF006E` | `#D4A574` |
| accentSoft | `--accent-soft` | `#E8D5A4` | `#FF6FAE` | `#B8874F` |
| success | `--ok` | `#57B87F` | `#39FF14` | `#2D6A4F` |
| warning | `--warn` | `#D89B3D` | `#FFB627` | `#B87333` |
| danger | `--danger` | `#CE4B33` | `#FF3B5C` | `#B3261E` |
| felt | `--felt` | `#1E7A4E` | `#0B4E63` | `#2D6A4F` |
| wood | `--wood` | `#4A2E1B` | `#2A3350` | `#A8794F` |

Fonts (`--display` / `--ui` / `--mono`):

| | Display | UI | Mono |
|---|---|---|---|
| Classic Felt | Young Serif | Schibsted Grotesk | Spline Sans Mono |
| Neon Arcade | Orbitron | Inter | JetBrains Mono |
| Minimal Daylight | Fraunces | DM Sans | IBM Plex Mono |

Radius `--r-sm/md/lg/full`, shadows `--sh-sm/md/lg/glow`, spacing `--sp-page/section/card` follow
the same per-theme pattern; read the definition files for exact values.

## Layout switches

| `layout` key | Classic Felt | Neon Arcade | Minimal Daylight |
|---|---|---|---|
| `publicNav` | `sticky-top` | `sidebar-left` | `centered-minimal` |
| `hero` | `split-grid` | `full-bleed-gradient` | `centered-stack` |
| `tableCards` | `grid-3` | `carousel` | `list-rows` |
| `menu` | `grid-cards` | `compact-list` | `magazine` |
| `booking` | `side-summary` | `step-wizard` | `inline-accordion` |
| `adminNav` | `top-tabs` | `left-sidebar` | `compact-top-chips` |
| `adminKPI` | `grid-6` | `bento-4` | `bento-4` |
| `kitchenBoard` | `3-column` | `2-column-wide` | `single-queue` |
| `density` | `comfortable` | `compact` | `spacious` |

Where each switch is honoured:

| Switch | Component |
|---|---|
| `publicNav` | `components/layout/PublicNav.tsx`, `MarketingLayout.tsx` |
| `hero` | `components/marketing/Hero.tsx` (and `PlaySection`, which only renders for `full-bleed-gradient`) |
| `tableCards` | `components/marketing/TableCards.tsx` |
| `menu` | `components/marketing/MenuSection.tsx` |
| `booking` | `components/marketing/BookingPanel.tsx` |
| `adminNav` | `components/layout/DashboardLayout.tsx` |
| `adminKPI` | `components/admin/KpiRow.tsx` |
| `kitchenBoard` | `pages/KitchenPage.tsx` |
| `density` | `[data-density]` in `styles/base.css` |

## Notes per theme

**Classic Felt** — the default and the brand. The playable snooker table sits beside the hero copy.

**Neon Arcade** — the sidebar collapses to a bottom bar under 900px, so the cart FAB lifts to clear
it. The hero mesh animation is CSS-only and stops under `prefers-reduced-motion`.

**Minimal Daylight** — the only light theme. Dashboards sit on `#F5F5F0` rather than the public
site's `#FAFAF8`. Dark mode is deliberately not supported. `/print` is always light in every theme.

## Adding a theme

1. Copy `src/themes/minimal.ts`, change `id`, `name`, `swatches`, tokens and layout switches.
2. Add the id to `ThemeId` in `types.ts` — TypeScript will then flag anything left to handle.
3. Register it in `src/themes/index.ts` (`THEMES`, `THEME_LIST`, `isThemeId`).
4. Load any new webfont in `index.html`.

Nothing else needs touching: the switcher, the admin default-theme picker and `applyTheme()` all
read from `THEME_LIST`.
