import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, isDemo, withTimeout } from "@/services/firebase";
import { CANCEL_WINDOW_H, GST_RATE } from "./constants";
import { todayStr } from "./formatters";
import { cartToOrderItems, createOrder } from "./orders";
import { upsertCustomerFromBooking } from "./customers";
import type { Booking, BookingStatus, Order } from "@/types";

/** The slice of a slot document availability actually needs. */
export type Slot = Pick<Booking, "startH" | "hours">;

/** Confirmed slots for one resource on one date. Fails open: a timeout shows slots free. */
export async function dayBookings(table: string, date: string): Promise<Pick<Booking, "startH" | "hours">[]> {
  if (isDemo()) return [];
  try {
    const q = query(
      collection(db(), "slots"),
      where("table", "==", table),
      where("date", "==", date),
      where("status", "==", "confirmed"),
    );
    const snap = await withTimeout(getDocs(q), 5000, null);
    if (!snap) {
      console.warn("Availability check timed out — showing slots as free.");
      return [];
    }
    return snap.docs.map((d) => d.data() as Pick<Booking, "startH" | "hours">);
  } catch (e) {
    console.warn("Availability check failed — showing slots as free.", e);
    return [];
  }
}

/**
 * Every confirmed slot for a date, keyed by resource name — one query for the
 * whole venue rather than one per table. `date` is a single-field equality, so
 * Firestore indexes it automatically and `slots` is already publicly readable.
 */
export async function dayBookingsAll(date: string): Promise<Map<string, Slot[]>> {
  const byTable = new Map<string, Slot[]>();
  if (isDemo()) return byTable;
  try {
    const q = query(collection(db(), "slots"), where("date", "==", date));
    const snap = await withTimeout(getDocs(q), 6000, null);
    if (!snap) {
      console.warn("Availability check timed out — showing everything as free.");
      return byTable;
    }
    for (const d of snap.docs) {
      const s = d.data() as Slot & { status?: string; table?: string };
      if (s.status && s.status !== "confirmed") continue;
      const key = s.table || "";
      if (!key) continue;
      const list = byTable.get(key);
      if (list) list.push({ startH: s.startH, hours: s.hours });
      else byTable.set(key, [{ startH: s.startH, hours: s.hours }]);
    }
    return byTable;
  } catch (e) {
    console.warn("Availability check failed — showing everything as free.", e);
    return byTable;
  }
}

/** Half-hour start hours already taken by a confirmed booking. */
export function blockedHours(taken: Pick<Booking, "startH" | "hours">[]): Set<number> {
  const set = new Set<number>();
  for (const b of taken) {
    const start = Number(b.startH) || 0;
    const hours = Number(b.hours) || 0;
    for (let k = 0; k < hours * 2; k++) set.add(start + k * 0.5);
  }
  return set;
}

export const bookingCode = (): string =>
  "RR" + Math.random().toString(36).slice(2, 6).toUpperCase();

/**
 * Write bookings/{id} plus the mirrored public slots/{id} doc that drives
 * availability for signed-out visitors. A food pre-order becomes its own KOT
 * ticket; the booking still saves if that ticket fails.
 */
export async function saveBooking(b: Omit<Booking, "id">): Promise<Booking> {
  const ref = await addDoc(collection(db(), "bookings"), {
    ...b,
    createdAt: serverTimestamp(),
  });
  const saved: Booking = { ...b, id: ref.id } as Booking;

  try {
    await setDoc(doc(db(), "slots", ref.id), {
      table: b.table,
      resource: b.table,
      resourceId: b.resourceId ?? null,
      date: b.date,
      startH: b.startH,
      hours: b.hours,
      status: b.status,
    });
  } catch (e) {
    console.warn("Slot mirror failed — availability may lag.", e);
  }

  const food = b.food || [];
  if (food.length) {
    try {
      const order = await createOrder({
        bookingId: ref.id,
        uid: b.uid,
        resourceId: b.resourceId,
        resource: b.table,
        items: cartToOrderItems(food),
        date: b.date,
        status: "placed",
        source: "booking",
      });
      saved.orderId = order.id;
      saved.kot = order.kot;
    } catch (e) {
      console.warn("Order ticket failed (booking still saved)", e);
    }
  }

  try {
    await upsertCustomerFromBooking(saved);
  } catch (e) {
    console.warn("Customer profile sync failed", e);
  }
  return saved;
}

/** Cancel and free the public slot. The slot id mirrors the booking id. */
export async function cancelBooking(bookingId: string, reason = "customer"): Promise<void> {
  await updateDoc(doc(db(), "bookings", bookingId), {
    status: "cancelled",
    cancelledAt: serverTimestamp(),
    cancelReason: reason,
  });
  try {
    await deleteDoc(doc(db(), "slots", bookingId));
  } catch {
    /* slot may already be gone */
  }
}

export async function setBookingStatus(bookingId: string, status: BookingStatus): Promise<void> {
  if (status === "cancelled") return cancelBooking(bookingId, "staff");
  await updateDoc(doc(db(), "bookings", bookingId), { status });
  try {
    await setDoc(doc(db(), "slots", bookingId), { status }, { merge: true });
  } catch {
    /* mirror is best-effort */
  }
}

/**
 * Start time as a real Date. Hours >= 24 belong to the following calendar day,
 * which `setHours` already handles by overflowing — nudging the date as well
 * would land the session a full day late.
 */
export function bookingStart(b: Pick<Booking, "date" | "startH">): Date | null {
  const [y, m, d] = String(b.date || "").split("-").map(Number);
  if (!y || !m || !d) return null;
  const h = Number(b.startH) || 0;
  const start = new Date(y, m - 1, d, 0, 0, 0, 0);
  start.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0);
  return start;
}

/** Free cancellation up to CANCEL_WINDOW_H before start. */
export function canCancelBooking(b: Booking | null, now = new Date()): boolean {
  if (!b || b.status !== "confirmed") return false;
  const start = bookingStart(b);
  if (!start) return false;
  return start.getTime() - now.getTime() >= CANCEL_WINDOW_H * 60 * 60 * 1000;
}

export type BillLineKind = "table" | "discount" | "food" | "gst";

export interface BillLine {
  kind: BillLineKind;
  label: string;
  qty: number;
  amount: number;
  kot?: number;
}

export interface Bill {
  lines: BillLine[];
  foodAmt: number;
  gst: number;
  tableAmt: number;
  total: number;
}

/** Receipt lines for a booking. Orders win over the legacy booking.food mirror. */
export function billLinesFromBooking(b: Booking, orders: Order[] = []): Bill {
  const lines: BillLine[] = [];
  const hours = b.hours || 0;
  const tableAmt = typeof b.tableAmt === "number" ? b.tableAmt : (b.rate || 0) * hours;

  if (tableAmt > 0) {
    lines.push({
      kind: "table",
      label: `${b.table || "Table"} · ${hours}h`,
      qty: 1,
      amount: tableAmt,
    });
  }
  if (b.discount) {
    lines.push({
      kind: "discount",
      label: b.discountLabels?.join(" · ") || "Happy hours discount",
      qty: 1,
      amount: -Math.abs(b.discount),
    });
  }

  const fromOrders: BillLine[] = [];
  for (const o of orders) {
    for (const it of o.items || []) {
      fromOrders.push({
        kind: "food",
        label: it.variant ? `${it.name} · ${it.variant}` : it.name,
        qty: it.qty || 1,
        amount: (it.qty || 1) * (it.price || 0),
        kot: o.kot,
      });
    }
  }

  if (fromOrders.length) {
    lines.push(...fromOrders);
  } else {
    for (const f of b.food || []) {
      lines.push({
        kind: "food",
        label: f.name,
        qty: f.qty || 1,
        amount: (f.qty || 1) * (f.price || 0),
      });
    }
  }

  const foodAmt =
    typeof b.foodAmt === "number"
      ? b.foodAmt
      : fromOrders.reduce((a, x) => a + x.amount, 0) ||
        (b.food || []).reduce((a, f) => a + (f.qty || 0) * (f.price || 0), 0);

  const gst = typeof b.gst === "number" ? b.gst : Math.round(foodAmt * GST_RATE);
  if (gst) lines.push({ kind: "gst", label: "GST 5% (food)", qty: 1, amount: gst });

  const total =
    typeof b.total === "number" ? b.total : lines.reduce((a, x) => a + (x.amount || 0), 0);

  return { lines, foodAmt, gst, tableAmt, total };
}

export const isActiveBooking = (b: Booking): boolean =>
  b.status !== "cancelled" && b.status !== "noshow";

/** The booking the customer is sitting at right now, if any. */
export function findLiveBooking(bookings: Booking[], now = new Date()): Booking | null {
  const today = todayStr();
  for (const b of bookings) {
    if (b.status !== "confirmed") continue;
    if (b.date !== today) continue;
    const start = bookingStart(b);
    if (!start) continue;
    const end = new Date(start.getTime() + (b.hours || 0) * 3600_000);
    // A 20-minute grace window either side keeps early arrivals in the flow.
    if (now.getTime() >= start.getTime() - 20 * 60_000 && now.getTime() <= end.getTime() + 20 * 60_000) {
      return b;
    }
  }
  return null;
}
