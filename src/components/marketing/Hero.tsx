import { Link } from "react-router-dom";
import { Button } from "@/components/ui";
import { VENUE } from "@/lib/constants";
import { SnookerTable } from "./SnookerTable";

const STATS = [
  { v: "7", l: "Tables & stations" },
  { v: "16h", l: "Open every day" },
  { v: "₹150", l: "From, per hour" },
];

export function Hero() {
  return (
    <section className="hero">
      <div className="wrap">
        <div className="hero__grid">
          <div className="hero__copy">
            <span className="hero__badge">
              <span className="hero__dot" aria-hidden="true" />
              Open now · till 2 am
            </span>

            <h1 className="hero__title">
              Rack up.
              <br />
              Reset. <em>Play.</em>
            </h1>

            <p className="sub hero__sub">
              Full-size snooker, Aramith pool, PS5 stations and a lounge with a real kitchen —
              bookable by the hour in {VENUE.addressShort}.
            </p>

            <div className="hero__ctas">
              <a href="#book">
                <Button size="lg">
                  Book a table
                </Button>
              </a>
              <a href="#menu">
                <Button variant="ghost" size="lg">
                  Browse the menu
                </Button>
              </a>
            </div>

            <dl className="hero__stats">
              {STATS.map((s) => (
                <div key={s.l}>
                  <dt>{s.v}</dt>
                  <dd>{s.l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="hero__media">
            <SnookerTable />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Kept as a named export so the router/page contract does not change. */
export function PlaySection() {
  return null;
}

export { Link };
