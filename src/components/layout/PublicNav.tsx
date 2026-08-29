import { Link } from "react-router-dom";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { VENUE } from "@/lib/constants";
import { canSeeAdmin, canSeeKitchen } from "@/lib/roles";
import { Button } from "@/components/ui";

const LINKS = [
  { href: "#tables", label: "Tables", icon: "◉" },
  { href: "#menu", label: "Menu", icon: "▤" },
  { href: "#book", label: "Book", icon: "◷" },
  { href: "#visit", label: "Visit", icon: "⚑" },
];

interface Props {
  onSignIn: () => void;
}

/**
 * One nav, three structures. `sticky-top` is a blurred top bar, `sidebar-left`
 * becomes a bottom bar under 900px, `centered-minimal` stacks logo over links.
 */
export function PublicNav({ onSignIn }: Props) {
  const { theme } = useTheme();
  const { user, role } = useAuth();
  const variant = theme.layout.publicNav;

  const brand = (
    <Link to="/" className="brand">
      Rack &amp; Reset <b>Gaming</b>
    </Link>
  );

  const links = (
    <nav className="nav__links" aria-label="Sections">
      {LINKS.map((l) => (
        <a key={l.href} href={l.href}>
          {variant === "sidebar-left" && (
            <span className="nav__ico" aria-hidden="true">
              {l.icon}
            </span>
          )}
          {l.label}
        </a>
      ))}
      {canSeeKitchen(role) && (
        <Link to="/kitchen">
          {variant === "sidebar-left" && <span className="nav__ico">▦</span>}
          Kitchen
        </Link>
      )}
      {canSeeAdmin(role) && (
        <Link to="/admin">
          {variant === "sidebar-left" && <span className="nav__ico">✦</span>}
          Admin
        </Link>
      )}
    </nav>
  );

  const account = user ? (
    <Link to="/dashboard" className="userchip">
      <span aria-hidden="true">◍</span>
      {user.displayName || user.email?.split("@")[0] || "Account"}
    </Link>
  ) : (
    <Button size="sm" variant="ghost" onClick={onSignIn}>
      Sign in
    </Button>
  );

  const phone = (
    <a className="tel-link" href={VENUE.phoneHref}>
      {VENUE.phone}
    </a>
  );

  if (variant === "sidebar-left") {
    return (
      <aside className="nav--sidebar-left" aria-label="Primary">
        {brand}
        {links}
        <div className="nav__cta">
          {phone}
          {account}
        </div>
      </aside>
    );
  }

  if (variant === "centered-minimal") {
    return (
      <header className="nav--centered-minimal">
        <div className="nav__top">
          {phone}
          {brand}
          {account}
        </div>
        {links}
      </header>
    );
  }

  return (
    <header className="nav--sticky-top">
      <div className="nav__in">
        {brand}
        {links}
        <div className="nav__cta">
          {phone}
          {account}
        </div>
      </div>
    </header>
  );
}
