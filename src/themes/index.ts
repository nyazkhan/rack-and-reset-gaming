import { classic } from "./classic";
import { neon } from "./neon";
import { minimal } from "./minimal";
import type { ThemeDefinition, ThemeId } from "./types";

export const THEMES: Record<ThemeId, ThemeDefinition> = { classic, neon, minimal };
export const THEME_LIST: ThemeDefinition[] = [classic, neon, minimal];
export const DEFAULT_THEME_ID: ThemeId = "classic";

export const isThemeId = (v: unknown): v is ThemeId =>
  v === "classic" || v === "neon" || v === "minimal";

export type { ThemeDefinition, ThemeId };
export * from "./types";
