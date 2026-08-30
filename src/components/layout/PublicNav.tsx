import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { VENUE } from "@/lib/constants";
import { ACTIVITIES } from "@/lib/activities";
import { canSeeAdmin, canSeeKitchen } from "@/lib/roles";
import { Button } from "@/components/ui";
import { Brand } from "./Brand";
import { initials } from "@/lib/formatters";

export function PublicNav({ onSignIn }: { onSignIn: () => void }) {
  const { user, role } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [playOpen, setPlayOpen] = useState(false);
  const playRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setPlayOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!playOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!playRef.current?.contains(e.target as Node)) setPlayOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPlayOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [playOpen]);

  const name = user?.displayName || user?.email?.split("@")[0] || "Account";
  const onPlayPage = ACTIVITIES.some((a) => pathname === `/${a.slug}`);

  const account = user ? (
    <Link to="/dashboard" className="userchip">
      <span className="avatar avatar--sm" aria-hidden="true">
        {initials(name)}
      </span>
      {name}
    </Link>
  ) : (
    <Button size="sm" onClick={onSignIn}>
      Sign in
    </Button>
  );

  return (
    <>
      <header className="pubnav">
        <div className="pubnav__in">
          <Brand />

          <nav className="pubnav__links" aria-label="Primary">
            <div className="playmenu" ref={playRef}>
              <button
                className={`playmenu__btn${onPlayPage ? " is-on" : ""}`}
                aria-expanded={playOpen}
                aria-haspopup="true"
                onClick={() => setPlayOpen((v) => !v)}
              >
                Play <span aria-hidden="true">▾</span>
              </button>
              {playOpen && (
                <div className="playmenu__panel" role="menu">
                  {ACTIVITIES.map((a) => (
                    <Link key={a.slug} to={`/${a.slug}`} role="menuitem" className="playmenu__item">
                      <b>{a.name}</b>
                      <span>{a.eyebrow}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Link to="/food" className={pathname === "/food" ? "is-on" : undefined}>
              Food
            </Link>
            <Link to="/book" className={pathname === "/book" ? "is-on" : undefined}>
              Book
            </Link>
            <Link to="/#visit">Visit</Link>
            {canSeeKitchen(role) && <Link to="/kitchen">Kitchen</Link>}
            {canSeeAdmin(role) && <Link to="/admin">Admin</Link>}
          </nav>

          <div className="pubnav__cta">
            <a className="tel-link" href={VENUE.phoneHref}>
              {VENUE.phone}
            </a>
            {account}
            <button
              className="pubnav__burger"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="mobile-menu">
          <p className="mobile-menu__label">Play</p>
          {ACTIVITIES.map((a) => (
            <Link key={a.slug} to={`/${a.slug}`}>
              {a.name}
            </Link>
          ))}
          <p className="mobile-menu__label">Visit us</p>
          <Link to="/food">Food menu</Link>
          <Link to="/book">Book a table</Link>
          <Link to="/#visit">Find us</Link>
          {canSeeKitchen(role) && <Link to="/kitchen">Kitchen board</Link>}
          {canSeeAdmin(role) && <Link to="/admin">Admin</Link>}
          <a className="mobile-menu__call" href={VENUE.phoneHref}>
            Call {VENUE.phone}
          </a>
        </div>
      )}
    </>
  );
}
