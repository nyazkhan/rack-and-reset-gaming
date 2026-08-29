import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Button, Chip, ThemeSwitcher } from "@/components/ui";
import { DemoBanner } from "./DemoBanner";

export interface TabDef {
  id: string;
  label: string;
  icon?: string;
}

interface Props {
  title: string;
  tabs?: TabDef[];
  active?: string;
  onTab?: (id: string) => void;
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * Admin / customer shell. adminNav drives the tab strip: top pills, compact
 * chips, or a left rail that collapses to a scrolling row on small screens.
 */
export function DashboardLayout({ title, tabs, active, onTab, actions, children }: Props) {
  const { theme } = useTheme();
  const { user, signOut } = useAuth();
  const variant = theme.layout.adminNav;

  const nav = tabs?.length ? (
    <div className={`adminnav--${variant}`}>
      <div className={variant === "left-sidebar" ? "" : "tabs"} role="tablist" aria-label={title}>
        {tabs.map((t) => (
          <Chip
            key={t.id}
            active={t.id === active}
            size={variant === "compact-top-chips" ? "sm" : "md"}
            role="tab"
            aria-selected={t.id === active}
            onClick={() => onTab?.(t.id)}
          >
            {variant === "left-sidebar" && t.icon && (
              <span className="nav__ico" aria-hidden="true">
                {t.icon}
              </span>
            )}
            {t.label}
          </Chip>
        ))}
      </div>
    </div>
  ) : null;

  const top = (
    <header className="dash__top">
      <div className="dash__top-in">
        <div className="row gap-12">
          <Link to="/" className="brand">
            Rack &amp; Reset
          </Link>
          <span className="muted" style={{ fontSize: 13 }}>
            / {title}
          </span>
        </div>
        <div className="row gap-10 wrapf">
          {actions}
          <ThemeSwitcher align="down" />
          {user && (
            <Button size="sm" variant="ghost" onClick={() => void signOut()}>
              Sign out
            </Button>
          )}
        </div>
      </div>
      {variant !== "left-sidebar" && nav}
    </header>
  );

  if (variant === "left-sidebar" && tabs?.length) {
    return (
      <div className="dash">
        <DemoBanner />
        {top}
        <div className="dash--left-sidebar">
          {nav}
          <div className="dash__body">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="dash">
      <DemoBanner />
      {top}
      <div className="dash__body">{children}</div>
    </div>
  );
}
