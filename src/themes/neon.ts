import type { ThemeDefinition } from "./types";

/** Theme 2 — Neon Arcade. Gaming cafe energy: deep navy, cyan/magenta, glow. */
export const neon: ThemeDefinition = {
  id: "neon",
  name: "Neon Arcade",
  description: "Gaming cafe energy — deep navy, electric cyan, magenta glow.",
  browserThemeColor: "#0A0E1A",
  swatches: ["#0A0E1A", "#00E5FF", "#FF006E"],
  tokens: {
    colors: {
      background: "#0A0E1A",
      backgroundImage:
        "radial-gradient(60rem 40rem at 15% -10%, rgba(0,229,255,.16), transparent 62%), radial-gradient(55rem 38rem at 90% 8%, rgba(255,0,110,.14), transparent 60%)",
      surface: "#101627",
      card: "#141C31",
      cardAlt: "#1B2440",
      border: "#27324F",
      text: "#EAF2FF",
      textMuted: "#8494B5",
      primary: "#00E5FF",
      primaryDeep: "#0090B8",
      primaryText: "#04121A",
      accent: "#FF006E",
      accentSoft: "#FF6FAE",
      accentText: "#12010A",
      success: "#39FF14",
      warning: "#FFB627",
      danger: "#FF3B5C",
      wood: "#2A3350",
      felt: "#0B4E63",
      feltDeep: "#062E3C",
    },
    fonts: {
      display: "'Orbitron', 'Space Grotesk', system-ui, sans-serif",
      ui: "'Inter', system-ui, sans-serif",
      mono: "'JetBrains Mono', ui-monospace, monospace",
    },
    radius: { sm: "6px", md: "8px", lg: "12px", full: "999px" },
    shadows: {
      sm: "0 1px 2px rgba(0,0,0,.5)",
      md: "0 10px 30px rgba(0,0,0,.55)",
      lg: "0 30px 60px rgba(0,0,0,.65)",
      glow: "0 0 0 1px rgba(0,229,255,.35), 0 0 22px rgba(0,229,255,.28)",
    },
    spacing: { page: "18px", section: "48px", card: "14px" },
  },
  layout: {
    publicNav: "sidebar-left",
    hero: "full-bleed-gradient",
    tableCards: "carousel",
    menu: "compact-list",
    booking: "step-wizard",
    adminNav: "left-sidebar",
    adminKPI: "bento-4",
    kitchenBoard: "2-column-wide",
    density: "compact",
  },
};
