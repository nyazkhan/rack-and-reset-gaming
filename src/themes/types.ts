export type ThemeId = "classic" | "neon" | "minimal";

export interface ThemeColors {
  background: string;
  backgroundImage: string;
  surface: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryDeep: string;
  primaryText: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  success: string;
  warning: string;
  danger: string;
  wood?: string;
  felt?: string;
  feltDeep?: string;
}

export interface ThemeTokens {
  colors: ThemeColors;
  fonts: { display: string; ui: string; mono: string };
  radius: { sm: string; md: string; lg: string; full: string };
  shadows: { sm: string; md: string; lg: string; glow: string };
  spacing: { page: string; section: string; card: string };
}

/** Layout pattern switches. Components branch on these — same data, different structure. */
export interface ThemeLayout {
  publicNav: "sticky-top" | "sidebar-left" | "centered-minimal";
  hero: "split-grid" | "full-bleed-gradient" | "centered-stack";
  tableCards: "grid-3" | "carousel" | "list-rows";
  menu: "grid-cards" | "compact-list" | "magazine";
  booking: "side-summary" | "step-wizard" | "inline-accordion";
  adminNav: "top-tabs" | "left-sidebar" | "compact-top-chips";
  adminKPI: "grid-6" | "bento-4" | "strip-scroll";
  kitchenBoard: "3-column" | "2-column-wide" | "single-queue";
  density: "comfortable" | "compact" | "spacious";
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  /** Drives the PWA theme-color meta tag. */
  browserThemeColor: string;
  /** Swatches shown in the ThemeSwitcher preview. */
  swatches: [string, string, string];
  tokens: ThemeTokens;
  layout: ThemeLayout;
}
