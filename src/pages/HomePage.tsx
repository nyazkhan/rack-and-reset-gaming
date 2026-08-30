import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { PageMeta } from "@/components/seo/PageMeta";
import { Hero } from "@/components/marketing/Hero";
import { Facilities } from "@/components/marketing/Facilities";
import { VisitSection } from "@/components/marketing/VisitSection";
import { CartBar } from "@/components/marketing/CartBar";
import { OrderStatusBanner } from "@/components/marketing/OrderStatusBanner";
import { MiniTable } from "@/components/marketing/MiniTable";
import { AuthModal } from "@/components/marketing/AuthModal";
import { Button, Card, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useCartContext } from "@/app/CartProvider";
import { useMyOrders } from "@/hooks/useMyOrders";
import { useResources } from "@/hooks/useResources";
import { useAvailability } from "@/hooks/useAvailability";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { ACTIVITIES } from "@/lib/activities";
import { defaultBookDate, fmtH, inr } from "@/lib/formatters";

/**
 * The homepage is a hub: it sends people to the thing they came for rather
 * than trying to be every page at once. Each card shows live availability.
 */
export function HomePage() {
  const { user } = useAuth();
  const cart = useCartContext();
  const { resources, loading } = useResources();
  const orders = useMyOrders(user?.uid);
  const availability = useAvailability(defaultBookDate());

  const [authOpen, setAuthOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  useScrollReveal([loading, resources.length]);

  const cards = useMemo(
    () =>
      ACTIVITIES.map((a) => {
        const mine = resources.filter((r) => r.type === a.resourceType);
        const slots = availability.slots(mine, 1);
        const next = slots.find((s) => !s.blocked);
        return {
          activity: a,
          count: mine.length,
          from: mine.length ? Math.min(...mine.map((r) => r.rate)) : 0,
          next,
        };
      }).filter((c) => c.count > 0),
    [resources, availability],
  );

  return (
    <MarketingLayout onSignIn={() => setAuthOpen(true)}>
      <PageMeta
        title="Rack & Reset Gaming Faridabad | Snooker, Pool, PlayStation & Bowlman — Sector 86"
        description="Rack & Reset Gaming in Sector 86, Faridabad — book snooker & pool tables, PlayStation consoles, and Bowlman kitchen food. Open daily 10 AM–2 AM. Call +91 78383 29347."
        path="/"
      />

      <OrderStatusBanner orders={orders} />
      <Hero />

      <section className="sec" id="tables">
        <div className="wrap">
          <div className="sec__head">
            <span className="eyebrow">Tables &amp; stations</span>
            <h2 className="h-sec">Pick your game</h2>
            <p className="sub">
              Everything is charged by the hour. These counts are live — what you see is what's
              free right now.
            </p>
          </div>

          {loading ? (
            <div className="hub">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} h={280} r={16} />
              ))}
            </div>
          ) : (
            <div className="hub">
              {cards.map(({ activity, count, from, next }) => (
                <Link className="hubcard" to={`/${activity.slug}`} key={activity.slug}>
                  <div className="hubcard__media">
                    <MiniTable />
                    <span className="hubcard__tag">{activity.eyebrow}</span>
                  </div>
                  <div className="grow">
                    <h3 className="hubcard__name">{activity.name}</h3>
                    <p className="hubcard__meta">
                      {count} {count === 1 ? "table" : activity.resourceType === "console" ? "stations" : "tables"}
                      {" · "}
                      {activity.blurb.split(".")[0]}.
                    </p>
                  </div>
                  <div className="hubcard__foot">
                    <span className="hubcard__rate">
                      from {inr(from)}
                      <span>/hr</span>
                    </span>
                    {availability.loading ? (
                      <span className="status status--neutral status--plain">checking…</span>
                    ) : next ? (
                      <span className="status status--ok status--plain">Free from {fmtH(next.h)}</span>
                    ) : (
                      <span className="status status--warn">Booked out</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <Facilities />

      <section className="sec teaser">
        <div className="wrap">
          <div className="teaser__grid">
            <Card className="teaser__card">
              <span className="eyebrow">Bowlman kitchen</span>
              <h2 className="h-sec" style={{ fontSize: 30 }}>
                Food, brought to your table
              </h2>
              <p className="sub" style={{ fontSize: 15 }}>
                Momos, bowls and appetizers cooked to order. Add it to your booking, or order
                mid-game from wherever you're sitting.
              </p>
              <Link to="/food" style={{ marginTop: 22, display: "inline-block" }}>
                <Button>See the menu</Button>
              </Link>
            </Card>
            <Card className="teaser__card teaser__card--dark">
              <span className="eyebrow" style={{ color: "var(--primary-light)" }}>
                Reserve
              </span>
              <h2 className="h-sec" style={{ fontSize: 30, color: "#fff" }}>
                Four taps to a table
              </h2>
              <p className="sub" style={{ fontSize: 15, color: "rgba(255,255,255,.72)" }}>
                Pick what you want to play, a day, how long, and a time. We'll assign a free
                table and hold it. Pay when you get here.
              </p>
              <Link to="/book" style={{ marginTop: 22, display: "inline-block" }}>
                <Button variant="accent" style={{ background: "#fff", borderColor: "#fff" }}>
                  Book a table
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </section>

      <VisitSection />

      <CartBar
        cart={cart}
        open={cartOpen}
        onOpen={() => setCartOpen(true)}
        onClose={() => setCartOpen(false)}
        onAddToBooking={() => {
          setCartOpen(false);
          window.location.href = "/book";
        }}
        onOrderNow={() => setCartOpen(false)}
      />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </MarketingLayout>
  );
}

export default HomePage;
