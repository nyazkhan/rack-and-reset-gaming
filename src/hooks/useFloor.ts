import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, isDemo } from "@/services/firebase";
import { toDate, venueDayStr } from "@/lib/formatters";
import { bookingStart } from "@/lib/bookings";
import { billFor, nowVenueHour } from "@/lib/counter";
import { demoBookings, demoOrders } from "@/lib/demoData";
import type { Bill } from "@/lib/counter";
import type { Booking, Order, Resource } from "@/types";

export type TableState = "free" | "soon" | "busy";

export interface FloorTable {
  resource: Resource;
  state: TableState;
  /** The session in play right now, if any. */
  booking: Booking | null;
  /** Live bill for that session. */
  bill: Bill | null;
  /** Minutes until the current session ends. */
  minutesLeft: number;
  /** The next reservation, when the table is free or ending soon. */
  next: Booking | null;
}

export interface FloorState {
  tables: FloorTable[];
  bookings: Booking[];
  orders: Order[];
  loading: boolean;
  /** Sum of every open tab on the floor. */
  openTotal: number;
  /** Sessions past their end time that nobody has settled yet. */
  overdue: number;
  busyCount: number;
  freeCount: number;
  /** Bookings made online for today that have not started yet. */
  upcoming: number;
  /** Tonight's closed tabs, newest first — the walk-in list once they have paid. */
  settled: Booking[];
  /** What has actually been taken tonight, split by how it was paid. */
  takings: { total: number; cash: number; upi: number; card: number };
}

/** A session counts as "ending soon" inside this window. */
const SOON_MINUTES = 15;

/**
 * Live picture of the room: today's bookings joined to today's orders, with a
 * running bill per table. Ticks every 30s so the clock and totals stay honest
 * without hammering Firestore.
 */
export function useFloor(resources: Resource[]): FloorState {
  const [bookings, setBookings] = useState<Booking[]>(() => (isDemo() ? demoBookings() : []));
  const [orders, setOrders] = useState<Order[]>(() => (isDemo() ? demoOrders() : []));
  const [loading, setLoading] = useState(!isDemo());
  const [, setTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (isDemo()) return;
    const date = venueDayStr();
    const unsubB = onSnapshot(
      query(collection(db(), "bookings"), where("date", "==", date)),
      (snap) => {
        setBookings(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking));
        setLoading(false);
      },
      (e) => {
        console.warn("Floor bookings feed failed", e);
        setLoading(false);
      },
    );
    const unsubO = onSnapshot(
      query(collection(db(), "orders"), where("date", "==", date)),
      (snap) => setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order)),
      (e) => console.warn("Floor orders feed failed", e),
    );
    return () => {
      unsubB();
      unsubO();
    };
  }, []);

  return useMemo<FloorState>(() => {
    const now = Date.now();
    const nowH = nowVenueHour();

    // Scope to the trading day here rather than trusting the query to have
    // done it — demo data and any future caller feed this hook unfiltered.
    const today = venueDayStr();
    const tonight = bookings.filter((b) => b.date === today);

    // A session is live from its start until its end, and stops counting the
    // moment it is settled or cancelled.
    const live = tonight.filter((b) => b.status === "confirmed");

    const tables: FloorTable[] = resources.map((r) => {
      const mine = live
        .filter((b) => b.resourceId === r.id || b.table === r.name)
        .sort((a, b) => a.startH - b.startH);

      const current =
        mine.find((b) => nowH >= b.startH && nowH < b.startH + b.hours) ??
        // A session whose time is up but which nobody settled still holds the
        // table — and still holds the money. It must not quietly drop off the
        // floor when the clock runs out; only settling clears it.
        mine.find((b) => nowH >= b.startH + b.hours) ??
        null;
      const next = mine.find((b) => b.startH > nowH) ?? null;

      // Negative once the booked time is spent, which is what drives the
      // "over by N min" state on the card and in the table sheet.
      let minutesLeft = 0;
      if (current) {
        const start = bookingStart(current)?.getTime() ?? now;
        minutesLeft = Math.round((start + current.hours * 3_600_000 - now) / 60_000);
      }

      const state: TableState = current
        ? "busy"
        : next && (next.startH - nowH) * 60 <= 45
          ? "soon"
          : "free";

      return {
        resource: r,
        state,
        booking: current,
        bill: current ? billFor(current, orders) : null,
        minutesLeft,
        next,
      };
    });

    const busy = tables.filter((t) => t.state === "busy");

    // A settled tab leaves the floor but not the evening: the manager still
    // needs to find it to reprint or resend the receipt.
    const settled = tonight
      .filter((b) => b.status === "completed")
      .sort((a, b) => {
        const ta = toDate(a.settledAt)?.getTime() ?? 0;
        const tb = toDate(b.settledAt)?.getTime() ?? 0;
        return tb === ta ? b.startH - a.startH : tb - ta;
      });

    const takings = { total: 0, cash: 0, upi: 0, card: 0 };
    for (const b of settled) {
      const amt = Number(b.total) || 0;
      takings.total += amt;
      if (b.payMethod === "cash") takings.cash += amt;
      else if (b.payMethod === "upi") takings.upi += amt;
      else if (b.payMethod === "card") takings.card += amt;
    }

    return {
      tables,
      bookings,
      orders,
      loading,
      openTotal: busy.reduce((a, t) => a + (t.bill?.total ?? 0), 0),
      overdue: busy.filter((t) => t.minutesLeft <= 0).length,
      busyCount: busy.length,
      freeCount: tables.length - busy.length,
      upcoming: live.filter((b) => b.startH > nowH).length,
      settled,
      takings,
    };
  }, [resources, bookings, orders, loading]);
}

export { SOON_MINUTES };
