import { useCallback, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { useAuth } from "@/hooks/useAuth";
import { useBooking } from "@/hooks/useBooking";
import type { UseBookingOptions, BookingState } from "@/hooks/useBooking";
import { useCartContext } from "@/app/CartProvider";
import { useToast } from "@/components/ui";
import { db, isDemo } from "@/services/firebase";
import { bookingCode, saveBooking } from "@/lib/bookings";
import { GST_RATE } from "@/lib/constants";
import { AuthModal } from "@/components/marketing/AuthModal";
import { ConfirmBookingModal } from "@/components/marketing/ConfirmBookingModal";
import type { ConfirmPayload } from "@/components/marketing/ConfirmBookingModal";
import { BookingSuccessModal } from "@/components/marketing/BookingSuccessModal";
import type { Booking, RateRule, Resource } from "@/types";

interface Args {
  resources: Resource[];
  rateRules: RateRule[];
  options?: UseBookingOptions;
}

export interface BookingFlow {
  bk: BookingState;
  foodTotal: number;
  /** Call from the widget's Continue button. */
  start: () => void;
  openSignIn: () => void;
  /** Render once per page — the confirm, success and auth dialogs. */
  dialogs: React.ReactNode;
}

/**
 * Everything after "Continue": the auth gate, the confirm dialog, the
 * last-moment availability re-check, the write, and the success screen.
 * Shared so the homepage, /book and every activity page behave identically.
 */
export function useBookingFlow({ resources, rateRules, options }: Args): BookingFlow {
  const { user } = useAuth();
  const { toast } = useToast();
  const cart = useCartContext();
  const bk = useBooking(resources, rateRules, options);

  const [authOpen, setAuthOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<Booking | null>(null);

  const foodTotal = cart.total;
  const gst = Math.round(foodTotal * GST_RATE);
  const grandTotal = bk.charge.amt + foodTotal + gst;

  const start = useCallback(() => {
    if (!bk.canBook) {
      toast("Pick a start time first.");
      return;
    }
    if (!user && !isDemo()) {
      setAuthOpen(true);
      return;
    }
    setConfirmError("");
    setConfirmOpen(true);
  }, [bk.canBook, user, toast]);

  const confirm = useCallback(
    async ({ name, phone, payMethod }: ConfirmPayload) => {
      const r = bk.resource;
      if (!r || bk.startH === null) return;
      setConfirmError("");

      if (isDemo()) {
        setConfirmOpen(false);
        toast("Preview mode — booking not saved.");
        return;
      }

      setBusy(true);
      try {
        if (user) {
          const cs = await getDoc(doc(db(), "customers", user.uid));
          if (cs.exists() && cs.data().banned) {
            setConfirmError("Online booking is paused for this account — please call the venue.");
            return;
          }
        }

        // Slots move fast on weekends; re-check the exact window before writing.
        const fresh = await getDocs(
          query(
            collection(db(), "slots"),
            where("date", "==", bk.date),
            where("table", "==", r.name),
          ),
        );
        const clash = fresh.docs
          .map((d) => d.data() as { startH: number; hours: number; status?: string })
          .filter((s) => !s.status || s.status === "confirmed")
          .some((s) => bk.startH! < s.startH + s.hours && s.startH < bk.startH! + bk.hours);

        if (clash) {
          setConfirmError("Sorry — that slot was just taken. Pick another time.");
          await bk.refresh();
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
          guests: bk.activity === "lounge" ? bk.guests : null,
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
        await bk.refresh();
      } catch (e) {
        setConfirmError(e instanceof Error ? e.message : "Booking failed. Please try again.");
      } finally {
        setBusy(false);
      }
    },
    [bk, cart, user, foodTotal, gst, grandTotal, toast],
  );

  const dialogs = (
    <>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <ConfirmBookingModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        bk={bk}
        total={grandTotal}
        error={confirmError}
        busy={busy}
        onConfirm={(p) => void confirm(p)}
      />
      <BookingSuccessModal booking={success} onClose={() => setSuccess(null)} />
    </>
  );

  return { bk, foodTotal, start, openSignIn: () => setAuthOpen(true), dialogs };
}
