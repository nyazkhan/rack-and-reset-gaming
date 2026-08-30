# Design system — Minimal v7

One theme. No runtime switching, no `ThemeProvider`, no theme switcher.

The palette is the official Minimal v7 palette, copied verbatim from the kit's
`src/colors.json` into `src/theme/palette.json`. Typography, shadows, spacing and component
shapes follow Minimal's documented conventions.

```
src/theme/palette.json   Official palette — do not hand-edit
src/theme/tokens.ts      JS-side tokens (canvas, charts)
src/styles/tokens.css    The same tokens as CSS custom properties on :root
src/styles/base.css      Reset, typography scale, form controls, helpers
src/components/ui/ui.css Component language (button, card, chip, label, table…)
```

Every colour in the app resolves to a custom property. Nothing is hardcoded in a component.

## Brand identity — "The House Plaque"

The logo is a members'-club plate: a high-contrast serif `R&R` monogram on bottle green, with a
brass rule and the address set as part of the mark. Colours were sampled from the approved
artwork, not eyeballed.

| Role | Token | Hex |
|---|---|---|
| Plaque deep | `--brand-deep` | `#0C271E` |
| Plaque panel | `--brand-panel` | `#123B2B` |
| Brass | `--brass` | `#C7B272` |
| Cream | `--cream` | `#F8F0E8` |
| Warm ground | `--brand-ground` | `#F4F1EA` |

Three lockups live in `src/components/layout/Logo.tsx`:

| Component | Where |
|---|---|
| `LogoBadge` | Header, dashboard sidebar, favicon, app icon |
| `LogoLockup` | Badge plus wordmark |
| `LogoPlaque` | Footer, and `mono` for receipts and engraving |

Below roughly 24px the gold hairline fills in, so `LogoBadge` takes a `plain` prop that drops it.

The monogram is **live text in Playfair Display**, not outlines. That is fine on screen but a
production logo should be converted to paths so it cannot shift if the webfont fails to load.

## Palette

| Role | Lighter | Light | Main | Dark | Darker |
|---|---|---|---|---|---|
| Primary | `#C8FAD6` | `#5BE49B` | **`#00A76F`** | `#007867` | `#004B50` |
| Secondary | `#EFD6FF` | `#C684FF` | `#8E33FF` | `#5119B7` | `#27097A` |
| Info | `#CAFDF5` | `#61F3F3` | `#00B8D9` | `#006C9C` | `#003768` |
| Success | `#D3FCD2` | `#77ED8B` | `#22C55E` | `#118D57` | `#065E49` |
| Warning | `#FFF5CC` | `#FFD666` | `#FFAB00` | `#B76E00` | `#7A4100` |
| Error | `#FFE9D5` | `#FFAC82` | `#FF5630` | `#B71D18` | `#7A0916` |

Greys run `#FCFDFD` (50) → `#141A21` (900). Body text is grey-800, secondary text grey-600,
dividers `rgba(145,158,171,.2)`.

## Typography

| Face | Used for | Variable |
|---|---|---|
| **Public Sans** | All UI, body, labels | `--ui` |
| **Barlow** | Display headings, KPI figures, KOT numbers | `--display` |
| **DM Mono** | Receipts and tabular figures | `--mono` |

Scale: h1 clamp(40–64), h2 clamp(32–48), h3 clamp(24–32), h4 20, h5 18, h6 16, body 14/16,
caption 12. Weights 400/500/600/700/800.

## Elevation

Minimal uses tinted grey shadows, never black.

```css
--sh-card:     0 0 2px 0 rgba(145,158,171,.2),  0 12px 24px -4px rgba(145,158,171,.12);
--sh-dropdown: 0 0 2px 0 rgba(145,158,171,.24), -20px 20px 40px -4px rgba(145,158,171,.24);
--sh-dialog:   -40px 40px 80px -8px rgba(145,158,171,.24);
--sh-primary:  0 8px 16px 0 rgba(0,167,111,.24);
```

## Shape

8px grid. Radii: `--r-xs` 4 (labels, table cells), `--r-sm` 8 (buttons, inputs, nav items),
`--r-md` 12 (tickets, drawers), `--r-lg` 16 (cards, modals).

## Signature patterns

- **Soft labels.** Status pills are a 16% tint of the hue with its `dark` shade for text —
  never a solid fill. `.status--ok`, `--warn`, `--bad`, `--neutral`, `--accent`.
- **Tinted stat tiles.** The overview's four headline figures use `lighter` backgrounds with
  `darker` text and no shadow; everything below is a white card.
- **Dashed dividers.** Table rows and list separators are `1px dashed` at 20% grey, not solid.
- **Neutral canvas.** Dashboards sit on grey-200 so white cards read as raised. The public site
  sits on white.
- **Blurred sticky headers.** 80% background with `backdrop-filter: blur(20px)`.

## Layout

| Surface | Structure |
|---|---|
| Public | Sticky blurred header → sections on white → grey-200 footer. Max width 1200px. |
| Dashboards | Fixed 280px sidebar with grouped nav → blurred header → grey-200 canvas. Max width 1440px. Sidebar becomes an overlay drawer under 1200px. |
| Kitchen | Full-height, three equal columns, no page chrome. |
| Print | Always light and unstyled by the app theme. |

## Adding a component

Read tokens, never literals:

```css
.thing {
  background: var(--paper);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  color: var(--text);
}
```

If you need a colour that is not a token, add it to `tokens.css` first.
