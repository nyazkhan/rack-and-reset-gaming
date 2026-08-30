import { Link } from "react-router-dom";
import { VENUE } from "@/lib/constants";
import { LogoPlaque } from "./Logo";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__grid">
        <div>
          <LogoPlaque width={240} />
          <p style={{ marginTop: 20, maxWidth: "34ch" }}>
            Snooker, pool, PlayStation and the Bowlman kitchen — bookable by the hour in Sector 86,
            Faridabad.
          </p>
        </div>
        <div>
          <h3>Visit</h3>
          <p>{VENUE.address}</p>
          <a href={VENUE.mapsUrl} target="_blank" rel="noreferrer">
            Open in Maps
          </a>
        </div>
        <div>
          <h3>Hours</h3>
          <p>{VENUE.hours}</p>
          <p>Last table start 1:00 am</p>
        </div>
        <div>
          <h3>Contact</h3>
          <a href={VENUE.phoneHref}>{VENUE.phone}</a>
          <a href={VENUE.whatsapp} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
          <Link to="/dashboard">My bookings</Link>
        </div>
      </div>
      <div className="footer__bar">
        <span>
          © {new Date().getFullYear()} {VENUE.name}
        </span>
        <span>Open seven days a week</span>
      </div>
    </footer>
  );
}
