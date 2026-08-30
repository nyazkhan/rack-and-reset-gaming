import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui";

import { canSeeAdmin, canSeeCounter, canSeeKitchen, canSeePrint } from "@/lib/roles";
import { Brand } from "./Brand";
import { DemoBanner } from "./DemoBanner";

export interface TabDef {
  id: string;
  label: string;
  icon?: string;
  /** Optional count pill, e.g. open tickets. */
  badge?: number;
  /** Sidebar section this item sits under. */
  group?: string;
}

interface Props {
  title: string;
  tabs?: TabDef[];
  active?: string;
  onTab?: (id: string) => void;
  actions?: ReactNode;
  /** Heading shown above the content area. */
  heading?: string;
  headingSub?: string;
  children: ReactNode;
}

/**
 * Minimal-style dashboard: fixed 280px sidebar, blurred sticky header, and a
 * neutral canvas so white cards read as raised. The sidebar becomes an
 * overlay drawer under 1200px.
 */
export function DashboardLayout({
  title,
  tabs,
  active,
  onTab,
  actions,
  heading,
  headingSub,
  children,
}: Props) {
  const { user, role, signOut } = useAuth();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = navOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [navOpen]);

  const groups = (tabs ?? []).reduce<Record<string, TabDef[]>>((acc, t) => {
    const g = t.group ?? "Manage";
    (acc[g] ??= []).push(t);
    return acc;
  }, {});

  const name = user?.displayName || user?.email?.split("@")[0] || "Guest";

  return (
    <div className="dash">
      <aside className={`dash__nav${navOpen ? " is-open" : ""}`} aria-label="Dashboard sections">
        <div className="dash__nav-brand">
          <Brand />
        </div>

        {Object.entries(groups).map(([group, items]) => (
          <div className="navgroup" key={group}>
            <p className="navgroup__label">{group}</p>
            {items.map((t) => (
              <button
                key={t.id}
                className={`navitem${t.id === active ? " is-on" : ""}`}
                aria-current={t.id === active ? "page" : undefined}
                onClick={() => {
                  onTab?.(t.id);
                  setNavOpen(false);
                }}
              >
                <span className="navitem__ico" aria-hidden="true">
                  {t.icon}
                </span>
                {t.label}
                {t.badge ? <span className="navitem__badge">{t.badge}</span> : null}
              </button>
            ))}
          </div>
        ))}

        <div className="navgroup">
          <p className="navgroup__label">Go to</p>
          <Link className="navitem" to="/">
            <span className="navitem__ico" aria-hidden="true">
              ⌂
            </span>
            Public site
          </Link>
          {canSeeCounter(role) && (
            <Link className="navitem" to="/floor">
              <span className="navitem__ico" aria-hidden="true">
                ▤
              </span>
              Counter
            </Link>
          )}
          {canSeeKitchen(role) && (
            <Link className="navitem" to="/kitchen">
              <span className="navitem__ico" aria-hidden="true">
                ▦
              </span>
              Kitchen board
            </Link>
          )}
          {canSeePrint(role) && (
            <Link className="navitem" to="/print">
              <span className="navitem__ico" aria-hidden="true">
                ⎙
              </span>
              Print &amp; reports
            </Link>
          )}
          {canSeeAdmin(role) && (
            <Link className="navitem" to="/admin">
              <span className="navitem__ico" aria-hidden="true">
                ✦
              </span>
              Admin
            </Link>
          )}
        </div>

        <div className="dash__nav-foot">
          <div className="nav-card">
            <p>
              Signed in as <b>{name}</b>
              <br />
              Role: {role}
            </p>
            {user && (
              <Button size="sm" variant="ghost" block onClick={() => void signOut()}>
                Sign out
              </Button>
            )}
          </div>
        </div>
      </aside>

      {navOpen && <div className="dash__scrim" onClick={() => setNavOpen(false)} />}

      <div className="dash__body">
        <DemoBanner />
        <header className="dash__top">
          <div className="dash__top-in">
            <div className="row gap-12">
              <button
                className="dash__burger"
                onClick={() => setNavOpen(true)}
                aria-label="Open navigation"
              >
                ☰
              </button>
              <div>
                <p className="dash__title">{title}</p>
                <p className="dash__crumb">{name}</p>
              </div>
            </div>
            <div className="row gap-8 wrapf">{actions}</div>
          </div>
        </header>

        <div className="dash__content">
          {heading && (
            <div className="page-head">
              <div>
                <h1 className="page-head__title">{heading}</h1>
                {headingSub && <p className="page-head__sub">{headingSub}</p>}
              </div>
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
