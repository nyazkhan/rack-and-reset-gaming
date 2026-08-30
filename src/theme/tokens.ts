import palette from "./palette.json";

/**
 * Minimal v7 design tokens.
 * The palette is the official one shipped with the kit (src/colors.json);
 * typography, shadows and spacing follow the kit's documented conventions.
 * JS consumers (the snooker canvas, charts) read from here; CSS reads the
 * mirrored custom properties in styles/tokens.css.
 */
export const PALETTE = palette;

export const GREY = palette.grey;

export const SHADOWS = {
  card: "0 0 2px 0 rgba(145,158,171,0.2), 0 12px 24px -4px rgba(145,158,171,0.12)",
  dropdown: "0 0 2px 0 rgba(145,158,171,0.24), -20px 20px 40px -4px rgba(145,158,171,0.24)",
  dialog: "-40px 40px 80px -8px rgba(145,158,171,0.24)",
  primary: "0 8px 16px 0 rgba(0,167,111,0.24)",
} as const;

/** Minimal ships Public Sans as the UI face and Barlow for display headings. */
export const FONTS = {
  ui: "'Public Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  display: "'Barlow', 'Public Sans', sans-serif",
  mono: "'DM Mono', ui-monospace, SFMono-Regular, monospace",
} as const;

export type StatusTone = "primary" | "secondary" | "info" | "success" | "warning" | "error";

/** Soft "Label" chips: 16% tint of the hue with its dark shade for text. */
export const softLabel = (tone: StatusTone) => ({
  background: `color-mix(in srgb, ${PALETTE[tone].main} 16%, transparent)`,
  color: PALETTE[tone].dark,
});
