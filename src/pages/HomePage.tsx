import { useCallback, useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { Hero, PlaySection } from "@/components/marketing/Hero";
import { TableCards } from "@/components/marketing/TableCards";
import { Facilities } from "@/components/marketing/Facilities";
import { MenuSection } from "@/components/marketing/MenuSection";
import { CartBar } from "@/components/marketing/CartBar";
import { BookingPanel } from "@/components/marketing/BookingPanel";
import { VisitSection } from "@/components/marketing/VisitSection";
import { AuthModal } from "@/components/marketing/AuthModal";
import { ConfirmBookingModal } from "@/components/marketing/ConfirmBookingModal";
import type { ConfirmPayload } from "@/components/marketing/ConfirmBookingModal";
import { BookingSuccessModal } from "@/components/marketing/BookingSuccessModal";
import { OrderStatusBanner } from "@/components/marketing/OrderStatusBanner";
import { OrderToTableModal } from "@/components/marketing/OrderToTableModal";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useMenu } from "@/hooks/useMenu";
import { useMyOrders } from "@/hooks/useMyOrders";
import { useResources } from "@/hooks/useResources";
import { useBooking, overlaps } from "@/hooks/useBooking";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { useToast } from "@/components/ui";
import { GST_RATE } from "@/lib/constants";
import { db, isDemo } from "@/services/firebase";
import { bookingCode, dayBookings, findLiveBooking, saveBooking } from "@/lib/bookings";
import { cartToOrderItems, createOrder } from "@/lib/orders";
import { isLounge } from "@/lib/resources";
import { todayStr } from "@/lib/formatters";
import type { Booking, Resource } from "@/types";

export function HomePage() {
  const { user } = useAuth();
  const { toast, error: toastError } = useToast();
  const { resources, rateRules, loading: loadingResources } = useResources();
  const { items: menu, loading: loadingMenu } = useMenu();
  const cart = useCart();
  const bk = useBooking(resources, rateRules);
  const orders = useMyOrders(user?.uid);

  const [authOpen, setAuthOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [booking, setBooking] = useState(false);
  const [success, setSuccess] = useState<Booking | null>(null);

  const [owpOpen, setOwpOpen] = useState(false);
  const [owpBusy, setOwpBusy] = useState(false);
  const [owpError, setOwpError] = useState("");
  const [liveBooking, setLiveBooking] = useState<Booking | null>(null);

  useScrollReveal([loadingResources, loadingMenu, menu.length]);

  const foodTotal = cart.total;
  const gst = Math.round(foodTotal * GST_RATE);
  const grandTotal = bk.charge.amt + foodTotal + gst;

  const pickResource = useCallback(
    (r: Resource) => {
      bk.setResource(r);
      document.getElementById("book")?.scrollIntoView({ behavior: "smooth" });
    },
    [bk],
  );

  const startBooking = useCallback(() => {
    if (bk.startH === null) {
      toast("Pick a start time first.");
      return;
    }
    if (!user && !isDemo()) {
      setAuthOpen(true);
      return;
    }
    setConfirmError("");
    setConfirmOpen(true);
  }, [bk.startH, user, toast]);

  const confirmBooking = useCallback(
    async ({ name, phone, payMethod }: ConfirmPayload) => {
      const r = bk.resource;
      if (!r || bk.startH === null) return;
      setConfirmError("");

      if (isDemo()) {
        setConfirmOpen(false);
        toast("Preview mode — booking not saved.", "info");
        return;
      }

      setBooking(true);
      try {
        if (user) {
          const cs = await getDoc(doc(db(), "customers", user.uid));
          if (cs.exists() && cs.data().banned) {
            setConfirmError("Online booking is paused for this account — please call the venue.");
            return;
          }
        }

        // Re-check availability at the last moment; slots move fast on weekends.
        const fresh = await dayBookings(r.name, bk.date);
        if (overlaps(bk.startH, bk.hours, fresh)) {
          setConfirmError("Sorry — that slot was just taken. Pick another time.");
          await bk.refreshSlots();
          return;
        }

        const saved = await saveBooking({
          uid: user?.uid ?? null,
          name,
          phone,
          email: user?.email ?? "",
          table: r.name,
          resourceId: r.id,
          date: bk.date,
          startH: bk.startH,
          hours: bk.hours,
          guests: isLounge(r) ? bk.guests : null,
          rate: r.rate,
          tableAmt: bk.charge.amt,
          discount: bk.charge.disc,
          discountLabels: bk.charge.labels,
          food: cart.lines.map(({ key: _key, ...line }) => line),
          foodAmt: foodTotal,
          gst,
          total: grandTotal,
          payMethod,
          status: "confirmed",
          code: bookingCode(),
          source: "web",
        });

        setConfirmOpen(false);
        setSuccess(saved);
        cart.clear();
        await bk.refreshSlots();
      } catch (e) {
        setConfirmError(e instanceof Error ? e.message : "Booking failed. Please try again.");
      } finally {
        setBooking(false);
      }
    },
    [bk, cart, user, foodTotal, gst, grandTotal, toast],
  );

  // Order-while-playing needs the booking the customer is sitting at right now.
  const openOrderToTable = useCallback(async () => {
    setCartOpen(false);
    setOwpError("");
    if (!user || isDemo()) {
      setLiveBooking(null);
      setOwpOpen(true);
      if (!user) setAuthOpen(true);
      return;
    }
    try {
      const snap = await getDocs(
        query(
          collection(db(), "bookings"),
          where("uid", "==", user.uid),
          where("date", "==", todayStr()),
        ),
      );
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking);
      setLiveBooking(findLiveBooking(list));
    } catch (e) {
      console.warn("Live booking lookup failed", e);
      setLiveBooking(null);
    }
    setOwpOpen(true);
  }, [user]);

  const sendOrderToTable = useCallback(async () => {
    if (!liveBooking) return;
    setOwpBusy(true);
    setOwpError("");
    try {
      const order = await createOrder({
        bookingId: liveBooking.id,
        uid: user?.uid ?? null,
        resourceId: liveBooking.resourceId,
        resource: liveBooking.table,
        items: cartToOrderItems(cart.lines),
        date: liveBooking.date,
        source: "table",
      });
      cart.clear();
      setOwpOpen(false);
      toast(`Sent to the kitchen — KOT #${order.kot}`, "ok");
    } catch (e) {
      setOwpError(e instanceof Error ? e.message : "Could not send the order.");
      toastError(e);
    } finally {
      setOwpBusy(false);
    }
  }, [liveBooking, cart, user, toast, toastError]);

  // A signed-in user who was mid-booking should land back on the booking form.
  useEffect(() => {
    if (user && authOpen) setAuthOpen(false);
  }, [user, authOpen]);

  return (
    <MarketingLayout onSignIn={() => setAuthOpen(true)}>
      <OrderStatusBanner orders={orders} />

      <Hero />
      <PlaySection />

      <section className="sec" id="tables">
        <div className="wrap">
          <p className="eyebrow">Tables &amp; stations</p>
          <h2 className="h-sec">Pick your game</h2>
          <TableCards resources={resources} loading={loadingResources} onBook={pickResource} />
        </div>
      </section>

      <Facilities />
      <MenuSection items={menu} loading={loadingMenu} cart={cart} />
      <BookingPanel bk={bk} resources={resources} foodTotal={foodTotal} onSubmit={startBooking} />
      <VisitSection />

      <CartBar
        cart={cart}
        open={cartOpen}
        onOpen={() => setCartOpen(true)}
        onClose={() => setCartOpen(false)}
        onAddToBooking={() => {
          setCartOpen(false);
          document.getElementById("book")?.scrollIntoView({ behavior: "smooth" });
          toast("Added to your booking — confirm below.", "ok");
        }}
        onOrderNow={() => void openOrderToTable()}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <ConfirmBookingModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        bk={bk}
        total={grandTotal}
        error={confirmError}
        busy={booking}
        onConfirm={(p) => void confirmBooking(p)}
      />
      <BookingSuccessModal booking={success} onClose={() => setSuccess(null)} />
      <OrderToTableModal
        open={owpOpen}
        onClose={() => setOwpOpen(false)}
        cart={cart}
        liveBooking={liveBooking}
        busy={owpBusy}
        error={owpError}
        onSend={() => void sendOrderToTable()}
      />
    </MarketingLayout>
  );
}

export default HomePage;
