import { useTheme } from "@/hooks/useTheme";
import { Button } from "@/components/ui";
import { VENUE } from "@/lib/constants";
import { SnookerTable } from "./SnookerTable";

const FACTS = (
  <div className="hero__facts">
    <span>
      Open <b>10 am – 2 am</b>
    </span>
    <span>
      From <b>₹150/hr</b>
    </span>
    <span>
      <b>{VENUE.addressShort}</b>
    </span>
  </div>
);

const COPY = (
  <>
    <p className="eyebrow">Snooker · Pool · PlayStation · Bowlman kitchen</p>
    <h1>Rack up. Reset. Play till 2 am.</h1>
    <p className="sub">
      Full-size snooker, Aramith pool tables, PS5 stations and a lounge that serves real food —
      all bookable by the hour in Sector 86, Faridabad.
    </p>
    <div className="hero__ctas">
      <a href="#book">
        <Button>Book a table</Button>
      </a>
      <a href="#menu">
        <Button variant="ghost">See the menu</Button>
      </a>
    </div>
    {FACTS}
  </>
);

/**
 * Three hero structures. `split-grid` puts the playable table beside the copy;
 * `full-bleed-gradient` runs an animated mesh and moves the game to its own
 * section; `centered-stack` stacks everything over a framed plate.
 */
export function Hero() {
  const { theme } = useTheme();
  const variant = theme.layout.hero;

  if (variant === "full-bleed-gradient") {
    return (
      <section className="hero hero--full-bleed-gradient">
        <div className="wrap">{COPY}</div>
      </section>
    );
  }

  if (variant === "centered-stack") {
    return (
      <section className="hero hero--centered-stack">
        <div className="wrap">
          {COPY}
          <div className="hero__plate">
            <SnookerTable />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="hero hero--split-grid">
      <div className="wrap">
        <div className="hero__grid">
          <div>{COPY}</div>
          <SnookerTable />
        </div>
      </div>
    </section>
  );
}

/** Neon moves the game out of the hero into a dedicated Play section. */
export function PlaySection() {
  const { theme } = useTheme();
  if (theme.layout.hero !== "full-bleed-gradient") return null;
  return (
    <section className="sec" id="play">
      <div className="wrap">
        <p className="eyebrow">Warm up</p>
        <h2 className="h-sec">Take a shot before you book</h2>
        <p className="sub" style={{ marginBottom: 22 }}>
          Drag back from the cue ball and let go. No coins needed.
        </p>
        <SnookerTable />
      </div>
    </section>
  );
}
