import type { ThemeDefinition } from "./types";

/** Theme 1 — Classic Felt. Premium snooker club: dark green-black, brass accents. */
export const classic: ThemeDefinition = {
  id: "classic",
  name: "Classic Felt",
  description: "Premium snooker club — dark lounge, felt green, brass accents.",
  browserThemeColor: "#0B100D",
  swatches: ["#0B100D", "#1E7A4E", "#CBA45C"],
  tokens: {
    colors: {
      background: "#0B100D",
      backgroundImage:
        "radial-gradient(70rem 45rem at 70% -10%, rgba(30,122,78,.18), transparent 60%)",
      surface: "#141B16",
      card: "#1A231C",
      cardAlt: "#202B22",
      border: "#2A3630",
      text: "#EFE9D8",
      textMuted: "#93A498",
      primary: "#1E7A4E",
      primaryDeep: "#125233",
      primaryText: "#EFE9D8",
      accent: "#CBA45C",
      accentSoft: "#E8D5A4",
      accentText: "#221A0C",
      success: "#57B87F",
      warning: "#D89B3D",
      danger: "#CE4B33",
      wood: "#4A2E1B",
      felt: "#1E7A4E",
      feltDeep: "#125233",
    },
    fonts: {
      display: "'Young Serif', Georgia, serif",
      ui: "'Schibsted Grotesk', system-ui, sans-serif",
      mono: "'Spline Sans Mono', ui-monospace, monospace",
    },
    radius: { sm: "10px", md: "12px", lg: "16px", full: "999px" },
    shadows: {
      sm: "0 1px 2px rgba(0,0,0,.35)",
      md: "0 8px 24px rgba(0,0,0,.35)",
      lg: "0 30px 50px rgba(0,0,0,.5)",
      glow: "inset 0 1px 0 rgba(255,255,255,.12)",
    },
    spacing: { page: "20px", section: "56px", card: "16px" },
  },
  layout: {
    publicNav: "sticky-top",
    hero: "split-grid",
    tableCards: "grid-3",
    menu: "grid-cards",
    booking: "side-summary",
    adminNav: "top-tabs",
    adminKPI: "grid-6",
    kitchenBoard: "3-column",
    density: "comfortable",
  },
};
