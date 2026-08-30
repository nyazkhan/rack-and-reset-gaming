import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { PageMeta } from "@/components/seo/PageMeta";
import { BookingWidget } from "@/components/booking/BookingWidget";
import { SnookerTable } from "@/components/marketing/SnookerTable";
import { PongTable } from "@/components/marketing/PongTable";
import { LoungeScene } from "@/components/marketing/LoungeScene";
import { CartBar } from "@/components/marketing/CartBar";
import { Button } from "@/components/ui";
import { useResources } from "@/hooks/useResources";
import { useBookingFlow } from "@/hooks/useBookingFlow";
import { useCartContext } from "@/app/CartProvider";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { ACTIVITIES, activityBySlug } from "@/lib/activities";
import { SITE_ORIGIN, VENUE } from "@/lib/constants";
import { fmtH, inr } from "@/lib/formatters";
import type { Activity } from "@/lib/activities";

function serviceSchema(a: Activity, from: number) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: `${a.name} at ${VENUE.name}`,
      serviceType: a.name,
      areaServed: { "@type": "City", name: "Faridabad" },
      provider: {
        "@type": "EntertainmentBusiness",
        name: VENUE.name,
        telephone: "+917838329347",
        url: SITE_ORIGIN,
      },
      offers: {
        "@type": "Offer",
        price: from,
        priceCurrency: "INR",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: from,
          priceCurrency: "INR",
          unitCode: "HUR",
        },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: a.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];
}

/** One template for snooker, pool, PlayStation and the lounge. */
export function ActivityPage() {
  // Routes are registered explicitly (/snooker, /pool, …) rather than as a
  // wildcard, so the slug comes off the path instead of a param.
  const slug = useLocation().pathname.replace(/^\/+|\/+$/g, "");
  const activity = activityBySlug(slug);
  const { resources, rateRules, loading } = useResources();
  const cart = useCartContext();
  const [cartOpen, setCartOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const flow = useBookingFlow({
    resources,
    rateRules,
    options: { activity: activity?.resourceType },
  });

  useScrollReveal([loading, slug]);

  if (!activity) return <Navigate to="/" replace />;

  const mine = resources.filter((r) => r.type === activity.resourceType);
  const from = mine.length ? Math.min(...mine.map((r) => r.rate)) : 0;
  const maxHours = mine.length ? Math.max(...mine.map((r) => r.maxHours || 4)) : 4;
  const nextFree = flow.bk.slots.find((s) => !s.blocked);

  return (
    <MarketingLayout onSignIn={flow.openSignIn}>
      <PageMeta
        title={activity.metaTitle}
        description={activity.metaDescription}
        path={`/${activity.slug}`}
        schema={serviceSchema(activity, from)}
      />

      <nav className="crumb wrap" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span>{activity.name}</span>
      </nav>

      <section className="act-hero">
        <div className="wrap">
          <div className="act-hero__grid">
            <div>
              <p className="eyebrow">{activity.eyebrow}</p>
              <h1 className="act-hero__title">
                {activity.heading}
                {activity.headingAccent && (
                  <>
                    {" "}
                    <em>{activity.headingAccent}</em>
                  </>
                )}
              </h1>
              <p className="sub" style={{ marginTop: 18 }}>
                {activity.blurb}
              </p>
              <div className="row gap-12 wrapf" style={{ marginTop: 26 }}>
                <a href="#book">
                  <Button size="lg">Book now</Button>
                </a>
                <a href="#book">
                  <Button size="lg" variant="ghost">
                    {nextFree ? `Next free ${fmtH(nextFree.h)}` : "See availability"}
                  </Button>
                </a>
              </div>
              <dl className="act-stats">
                <div>
                  <dt>{inr(from)}</dt>
                  <dd>per hour</dd>
                </div>
                <div>
                  <dt>
                    1–{maxHours}h
                  </dt>
                  <dd>booking length</dd>
                </div>
                <div>
                  <dt>{mine.length}</dt>
                  <dd>{mine.length === 1 ? "table" : "available"}</dd>
                </div>
              </dl>
            </div>
            <div className="act-hero__media">
              {activity.media === "pong" ? (
                <PongTable />
              ) : activity.media === "lounge" ? (
                <LoungeScene />
              ) : (
                <SnookerTable />
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec__head">
            <span className="eyebrow">What you get</span>
            <h2 className="h-sec">Included in the hour</h2>
          </div>
          <div className="fac-grid">
            {activity.features.map((f) => (
              <article className="fac" key={f.title}>
                <div className="fac__ico" aria-hidden="true">
                  {f.icon}
                </div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="sec book" id="book">
        <div className="wrap">
          <div className="sec__head">
            <span className="eyebrow">Reserve</span>
            <h2 className="h-sec">Book {activity.name.toLowerCase()}</h2>
            <p className="sub">
              Pick a day, how long you want, and a time. We'll assign a free table.
            </p>
          </div>
          <BookingWidget
            bk={flow.bk}
            resources={resources}
            foodTotal={flow.foodTotal}
            onSubmit={flow.start}
            locked
          />
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec__head">
            <span className="eyebrow">Good to know</span>
            <h2 className="h-sec">Common questions</h2>
          </div>
          <div className="faq">
            {activity.faq.map((f, i) => (
              <div className="faq__item" key={f.q}>
                <button
                  className="faq__q"
                  aria-expanded={openFaq === i}
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span>{f.q}</span>
                  <span aria-hidden="true">{openFaq === i ? "−" : "+"}</span>
                </button>
                {openFaq === i && <p className="faq__a">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec related">
        <div className="wrap">
          <p className="eyebrow" style={{ marginBottom: 20 }}>
            Also here
          </p>
          <div className="fac-grid">
            {activity.related.map((slugOrFood) => {
              if (slugOrFood === "food") {
                return (
                  <Link className="relcard" to="/food" key="food">
                    <b>Bowlman kitchen</b>
                    <span>Order to your table while you play →</span>
                  </Link>
                );
              }
              const other = ACTIVITIES.find((a) => a.slug === slugOrFood);
              if (!other) return null;
              const rate = resources
                .filter((r) => r.type === other.resourceType)
                .map((r) => r.rate);
              return (
                <Link className="relcard" to={`/${other.slug}`} key={other.slug}>
                  <b>
                    {other.name}
                    {rate.length ? ` · from ${inr(Math.min(...rate))}/hr` : ""}
                  </b>
                  <span>{other.eyebrow} →</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <CartBar
        cart={cart}
        open={cartOpen}
        onOpen={() => setCartOpen(true)}
        onClose={() => setCartOpen(false)}
        onAddToBooking={() => {
          setCartOpen(false);
          document.getElementById("book")?.scrollIntoView({ behavior: "smooth" });
        }}
        onOrderNow={() => setCartOpen(false)}
      />
      {flow.dialogs}
    </MarketingLayout>
  );
}

export default ActivityPage;
