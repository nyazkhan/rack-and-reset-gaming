import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { DEFAULT_THEME_ID, THEMES, THEME_LIST, isThemeId } from "./index";
import type { ThemeDefinition, ThemeId } from "./types";
import { applyTheme } from "./applyTheme";

const STORAGE_KEY = "theme";

export interface ThemeContextValue {
  theme: ThemeDefinition;
  themeId: ThemeId;
  themes: ThemeDefinition[];
  /** Explicit user choice — persists to localStorage. */
  setTheme: (id: ThemeId) => void;
  /** Venue-wide default from Firestore settings/ops; loses to a user choice. */
  setVenueDefault: (id: ThemeId) => void;
  /** True when the user has picked a theme themselves. */
  isUserChoice: boolean;
  resetToVenueDefault: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStored(): ThemeId | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return isThemeId(v) ? v : null;
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [userChoice, setUserChoice] = useState<ThemeId | null>(readStored);
  const [venueDefault, setVenueDefaultState] = useState<ThemeId>(DEFAULT_THEME_ID);

  const themeId = userChoice ?? venueDefault;
  const theme = THEMES[themeId] ?? THEMES[DEFAULT_THEME_ID];

  // Apply synchronously on first paint so there is no unthemed flash.
  const applied = useRef<ThemeId | null>(null);
  if (typeof document !== "undefined" && applied.current !== themeId) {
    applied.current = themeId;
    applyTheme(theme);
  }
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setTheme = useCallback((id: ThemeId) => {
    setUserChoice(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* private mode — theme still applies for this session */
    }
  }, []);

  const resetToVenueDefault = useCallback(() => {
    setUserChoice(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const setVenueDefault = useCallback((id: ThemeId) => setVenueDefaultState(id), []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      themeId,
      themes: THEME_LIST,
      setTheme,
      setVenueDefault,
      isUserChoice: userChoice !== null,
      resetToVenueDefault,
    }),
    [theme, themeId, setTheme, setVenueDefault, userChoice, resetToVenueDefault],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
