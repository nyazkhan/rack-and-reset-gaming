import { Link } from "react-router-dom";
import { VENUE } from "@/lib/constants";
import { ThemeSwitcher } from "@/components/ui";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__grid">
        <div>
          <h4>Visit</h4>
          <p>{VENUE.address}</p>
          <p style={{ marginTop: 8 }}>
            <a href={VENUE.mapsUrl} target="_blank" rel="noreferrer">
              Open in Maps →
            </a>
          </p>
        </div>
        <div>
          <h4>Hours</h4>
          <p>{VENUE.hours}</p>
          <p>Last table start 1:00 am</p>
        </div>
        <div>
          <h4>Contact</h4>
          <p>
            <a href={VENUE.phoneHref}>{VENUE.phone}</a>
          </p>
          <p>
            <a href={VENUE.whatsapp} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </p>
          <p>
            <Link to="/dashboard">My bookings</Link>
          </p>
        </div>
      </div>
      <div className="footer__bar">
        <span>© {new Date().getFullYear()} {VENUE.name}</span>
        <ThemeSwitcher />
      </div>
    </footer>
  );
}
