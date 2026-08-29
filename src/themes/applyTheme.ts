import type { ThemeDefinition } from "./types";

const CAMEL_TO_KEBAB = (s: string) => s.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());

const COLOR_VAR: Record<string, string> = {
  background: "--bg",
  backgroundImage: "--bg-image",
  surface: "--surface",
  card: "--card",
  cardAlt: "--card-alt",
  border: "--line",
  text: "--text",
  textMuted: "--muted",
  primary: "--primary",
  primaryDeep: "--primary-deep",
  primaryText: "--primary-text",
  accent: "--accent",
  accentSoft: "--accent-soft",
  accentText: "--accent-text",
  success: "--ok",
  warning: "--warn",
  danger: "--danger",
  wood: "--wood",
  felt: "--felt",
  feltDeep: "--felt-deep",
};

/**
 * Write a theme's tokens onto :root as custom properties and stamp the layout
 * switches as data-attributes. Everything visual reads from here, so a swap is
 * instant and needs no re-render of the CSS layer.
 */
export function applyTheme(theme: ThemeDefinition): void {
  const root = document.documentElement;
  const s = root.style;

  for (const [key, value] of Object.entries(theme.tokens.colors)) {
    const varName = COLOR_VAR[key] ?? `--${CAMEL_TO_KEBAB(key)}`;
    if (value) s.setProperty(varName, value);
  }
  s.setProperty("--display", theme.tokens.fonts.display);
  s.setProperty("--ui", theme.tokens.fonts.ui);
  s.setProperty("--mono", theme.tokens.fonts.mono);

  for (const [k, v] of Object.entries(theme.tokens.radius)) s.setProperty(`--r-${k}`, v);
  for (const [k, v] of Object.entries(theme.tokens.shadows)) s.setProperty(`--sh-${k}`, v);
  for (const [k, v] of Object.entries(theme.tokens.spacing)) s.setProperty(`--sp-${k}`, v);

  root.dataset.theme = theme.id;
  root.dataset.density = theme.layout.density;
  root.style.colorScheme = theme.id === "minimal" ? "light" : "dark";

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = theme.browserThemeColor;
}
