import { useState } from "react";
import { Link } from "react-router-dom";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { PageMeta } from "@/components/seo/PageMeta";
import { BookingWidget } from "@/components/booking/BookingWidget";
import { CartBar } from "@/components/marketing/CartBar";
import { useResources } from "@/hooks/useResources";
import { useBookingFlow } from "@/hooks/useBookingFlow";
import { useCartContext } from "@/app/CartProvider";
import { SITE_ORIGIN, VENUE } from "@/lib/constants";

const SCHEMA = {
  "@context": "https://schema.org",
  "@type": "ReserveAction",
  name: "Book a table at Rack & Reset Gaming",
  target: {
    "@type": "EntryPoint",
    urlTemplate: `${SITE_ORIGIN}/book`,
    actionPlatform: [
      "https://schema.org/DesktopWebPlatform",
      "https://schema.org/MobileWebPlatform",
    ],
  },
};

export function BookPage() {
  const { resources, rateRules } = useResources();
  const cart = useCartContext();
  const [cartOpen, setCartOpen] = useState(false);
  const flow = useBookingFlow({ resources, rateRules });

  return (
    <MarketingLayout onSignIn={flow.openSignIn}>
      <PageMeta
        title="Book a table — snooker, pool, PlayStation or lounge"
        description="Book snooker, pool, a PlayStation 5 station or a lounge table at Rack & Reset Gaming, Sector 86, Faridabad. Live availability, from ₹150 per hour, open 10 am – 2 am daily."
        path="/book"
        schema={SCHEMA}
      />

      <nav className="crumb wrap" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span>Book</span>
      </nav>

      <section className="sec book" style={{ paddingTop: 24 }}>
        <div className="wrap">
          <div className="sec__head">
            <span className="eyebrow">Reserve</span>
            <h1 className="h-sec" style={{ fontSize: "clamp(32px,4vw,44px)" }}>
              Book a table
            </h1>
            <p className="sub">
              Four questions and you're done. Pay at the venue — free cancellation up to two hours
              before you play.
            </p>
          </div>

          <BookingWidget
            bk={flow.bk}
            resources={resources}
            foodTotal={flow.foodTotal}
            onSubmit={flow.start}
          />

          <p className="sub" style={{ marginTop: 32, fontSize: 14 }}>
            Booking for more than four hours, or for a group across several tables? Call{" "}
            <a href={VENUE.phoneHref}>{VENUE.phone}</a> and we'll set it up.
          </p>
        </div>
      </section>

      <CartBar
        cart={cart}
        open={cartOpen}
        onOpen={() => setCartOpen(true)}
        onClose={() => setCartOpen(false)}
        onAddToBooking={() => setCartOpen(false)}
        onOrderNow={() => setCartOpen(false)}
      />
      {flow.dialogs}
    </MarketingLayout>
  );
}

export default BookPage;
