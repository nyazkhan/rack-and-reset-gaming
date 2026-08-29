import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/hooks/useTheme";
import type { ThemeId } from "@/themes";

/** Dropdown with live colour-swatch previews. Applies on click, no reload. */
export function ThemeSwitcher({ align = "up", label = "Theme" }: { align?: "up" | "down"; label?: string }) {
  const { theme, themeId, themes, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (id: ThemeId) => {
    setTheme(id);
    setOpen(false);
  };

  return (
    <div className="theme-switch" ref={root}>
      <button
        className="theme-switch__btn"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="theme-switch__dots" aria-hidden="true">
          {theme.swatches.map((c) => (
            <span key={c} className="theme-switch__dot" style={{ background: c }} />
          ))}
        </span>
        {label}
      </button>

      {open && (
        <div className={`theme-switch__menu${align === "down" ? " is-below" : ""}`} role="menu">
          {themes.map((t) => (
            <button
              key={t.id}
              role="menuitemradio"
              aria-checked={t.id === themeId}
              className={`theme-switch__opt${t.id === themeId ? " is-on" : ""}`}
              onClick={() => pick(t.id)}
            >
              <span className="theme-switch__dots" aria-hidden="true" style={{ marginTop: 3 }}>
                {t.swatches.map((c) => (
                  <span key={c} className="theme-switch__dot" style={{ background: c }} />
                ))}
              </span>
              <span>
                <span className="theme-switch__name">{t.name}</span>
                <span className="theme-switch__desc">{t.description}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
