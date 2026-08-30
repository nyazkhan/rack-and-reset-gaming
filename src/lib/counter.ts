import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db, isDemo } from "@/services/firebase";
import { CLOSE_H, OPEN_H, RECEIPT_LINK_DAYS } from "./constants";
import { venueDayStr } from "./formatters";
import { bookingCode, dayBookingsAll, saveBooking } from "./bookings";
import { cartToOrderItems, createOrder, orderAmounts } from "./orders";
import { tableCharge } from "./pricing";
import { digitsOnly, isValidMobile } from "./phone";
import type { Slot } from "./bookings";
import type { Booking, CartLine, FoodLine, Order, PayMethod, RateRule, Resource } from "@/types";

/**
 * Current time on the venue clock, rounded down to the half hour.
 * The venue runs past midnight, so 00:30 is hour 24.5 rather than 0.5.
 */
export function nowVenueHour(now = new Date()): number {
  let h = now.getHours() + (now.getMinutes() >= 30 ? 0.5 : 0);
  if (h < OPEN_H) h += 24;
  return h;
}

const overlaps = (startH: number, hours: number, taken: Slot[]): boolean =>
  taken.some((b) => startH < b.startH + b.hours && b.startH < startH + hours);

/** Longest booking that fits before close, capped by the resource's own max. */
export function maxHoursFrom(startH: number, resource: Resource, taken: Slot[] = []): number {
  const ceiling = Math.min(resource.maxHours || 4, Math.floor(CLOSE_H - startH));
  for (let h = ceiling; h >= 1; h--) {
    if (!overlaps(startH, h, taken)) return h;
  }
  return 0;
}

export interface SeatArgs {
  resource: Resource;
  hours: number;
  guests?: number | null;
  name?: string;
  phone?: string;
  rateRules: RateRule[];
  staffUid?: string | null;
}

/**
 * Seats a walk-in on a table, starting now. Unlike the public flow there is no
 * date to pick — the clock starts when the manager taps the button.
 */
export async function seatWalkIn({
  resource,
  hours,
  guests,
  name,
  phone,
  rateRules,
  staffUid,
}: SeatArgs): Promise<Booking> {
  if (isDemo()) throw new Error("Preview mode — nothing is saved.");
  const date = venueDayStr();
  const startH = nowVenueHour();

  if (startH + hours > CLOSE_H) {
    throw new Error("That would run past closing. Try a shorter session.");
  }

  // Last-moment check: an online booking may have taken this table since the
  // floor view last refreshed.
  const busy = (await dayBookingsAll(date)).get(resource.name) ?? [];
  if (overlaps(startH, hours, busy)) {
    throw new Error(`${resource.name} is booked during that time. Pick another table.`);
  }

  const mobile = phone ? digitsOnly(phone) : "";
  if (!name?.trim() || !isValidMobile(mobile)) {
    throw new Error("A name and a 10-digit mobile are needed to seat a walk-in.");
  }

  const charge = tableCharge(date, startH, hours, resource, rateRules);

  const booking = await saveBooking({
    uid: null,
    name: name.trim(),
    phone: mobile,
    table: resource.name,
    resourceId: resource.id,
    date,
    startH,
    hours,
    guests: guests ?? null,
    rate: resource.rate,
    tableAmt: charge.amt,
    discount: charge.disc,
    discountLabels: charge.labels,
    foodAmt: 0,
    gst: 0,
    total: charge.amt,
    payMethod: "venue",
    status: "confirmed",
    code: bookingCode(),
    source: "counter",
    settledBy: staffUid ?? null,
  });

  if (isValidMobile(mobile)) {
    // Best-effort: a failed directory write must not lose the booking.
    void linkWalkInCustomer(mobile, booking).catch((e) =>
      console.warn("Walk-in customer link failed", e),
    );
  }

  return booking;
}

/**
 * Adds an hour to a running session, if the table is still free for it, and
 * re-prices the whole booking. The extra hour may cross into or out of a
 * happy-hour window, so the session is charged from scratch rather than having
 * a flat rate bolted on.
 */
export async function extendBooking(
  booking: Booking,
  resource: Resource | null,
  rateRules: RateRule[],
  extraHours = 1,
): Promise<number> {
  if (isDemo()) throw new Error("Preview mode — nothing is saved.");
  const nextHours = booking.hours + extraHours;
  if (booking.startH + nextHours > CLOSE_H) {
    throw new Error("We close at 2 am — that would run over.");
  }

  const busy = (await dayBookingsAll(booking.date)).get(booking.table) ?? [];
  // Ignore this booking's own slot when checking for a clash.
  const others = busy.filter(
    (b) => !(b.startH === booking.startH && b.hours === booking.hours),
  );
  if (overlaps(booking.startH + booking.hours, extraHours, others)) {
    throw new Error("Someone has this table booked next. Move them to another one.");
  }

  const charge = resource
    ? tableCharge(booking.date, booking.startH, nextHours, resource, rateRules)
    : { amt: (booking.rate || 0) * nextHours, disc: 0, labels: [] as string[] };

  await updateDoc(doc(db(), "bookings", booking.id), {
    hours: nextHours,
    tableAmt: charge.amt,
    discount: charge.disc,
    discountLabels: charge.labels,
    total: charge.amt + (booking.foodAmt || 0) + (booking.gst || 0),
  });
  try {
    await setDoc(doc(db(), "slots", booking.id), { hours: nextHours }, { merge: true });
  } catch {
    /* slot mirror is best-effort */
  }
  return nextHours;
}

/** Sends a counter-taken order to the kitchen against a table. */
export async function addOrderToBooking(
  booking: Booking,
  lines: (CartLine | FoodLine)[],
): Promise<Order> {
  if (isDemo()) throw new Error("Preview mode — nothing is sent to the kitchen.");
  return createOrder({
    bookingId: booking.id,
    uid: booking.uid ?? null,
    resourceId: booking.resourceId,
    resource: booking.table,
    items: cartToOrderItems(lines),
    date: booking.date,
    source: "counter",
  });
}

/** Food with no table — someone buying at the counter and leaving. */
export async function counterSale(lines: (CartLine | FoodLine)[]): Promise<Order> {
  if (isDemo()) throw new Error("Preview mode — nothing is sent to the kitchen.");
  return createOrder({
    bookingId: null,
    uid: null,
    resourceId: null,
    resource: "Counter",
    items: cartToOrderItems(lines),
    date: venueDayStr(),
    source: "counter",
  });
}

export interface Bill {
  tableAmt: number;
  discount: number;
  foodAmt: number;
  gst: number;
  total: number;
}

/** Live bill for a table: table charge, minus discount, plus food and its GST. */
export function billFor(booking: Booking, orders: Order[]): Bill {
  const mine = orders.filter((o) => o.bookingId === booking.id && o.status !== "cancelled");
  const items = mine.flatMap((o) => o.items ?? []);
  const { amount, gst } = orderAmounts(items);
  const tableAmt =
    typeof booking.tableAmt === "number" ? booking.tableAmt : booking.rate * booking.hours;

  return {
    tableAmt,
    discount: booking.discount || 0,
    foodAmt: amount,
    gst,
    total: tableAmt + amount + gst,
  };
}

/**
 * Credential for the public bill link. Minted here rather than in a Cloud
 * Function so the link works with no backend beyond the one that serves it —
 * the automatic WhatsApp send is a separate, optional concern.
 */
export function mintReceiptToken(): string {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

/**
 * Closes the tab: records how it was paid, stamps the totals onto the booking
 * so reports do not have to re-derive them, and frees the slot.
 */
export async function settleBooking(
  booking: Booking,
  payMethod: PayMethod,
  bill: Bill,
  staffUid?: string | null,
): Promise<void> {
  if (isDemo()) throw new Error("Preview mode — nothing is saved.");
  // Reuse an existing token so re-settling never invalidates a link the
  // customer already has.
  const receiptToken = booking.receiptToken || mintReceiptToken();

  await updateDoc(doc(db(), "bookings", booking.id), {
    status: "completed",
    paid: true,
    payMethod,
    foodAmt: bill.foodAmt,
    gst: bill.gst,
    total: bill.total,
    settledAt: serverTimestamp(),
    settledBy: staffUid ?? null,
    receiptToken,
    receiptViews: booking.receiptViews ?? 0,
    receiptExpiresAt: new Date(Date.now() + RECEIPT_LINK_DAYS * 86_400_000),
  });

  try {
    await setDoc(doc(db(), "slots", booking.id), { status: "completed" }, { merge: true });
  } catch {
    /* mirror is best-effort */
  }

  if (booking.phone && isValidMobile(booking.phone)) {
    void linkWalkInCustomer(digitsOnly(booking.phone), { ...booking, total: bill.total }).catch(
      (e) => console.warn("Walk-in customer update failed", e),
    );
  }
}

/**
 * Walk-ins have no login, so their history is keyed on the mobile number the
 * manager typed. Signed-in customers keep using their uid — these are separate
 * records, and merging them would need a deliberate migration.
 */
export async function linkWalkInCustomer(mobile: string, booking: Booking): Promise<void> {
  if (isDemo() || !isValidMobile(mobile)) return;
  const id = digitsOnly(mobile);
  const ref = doc(db(), "customers", id);
  const snap = await getDoc(ref);
  const prev = snap.exists() ? snap.data() : {};

  await setDoc(
    ref,
    {
      name: booking.name && booking.name !== "Walk-in" ? booking.name : prev.name || "Walk-in",
      phone: id,
      email: prev.email || "",
      visits: (Number(prev.visits) || 0) + 1,
      totalSpend: (Number(prev.totalSpend) || 0) + (Number(booking.total) || 0),
      totalHours: (Number(prev.totalHours) || 0) + (Number(booking.hours) || 0),
      foodSpend: (Number(prev.foodSpend) || 0) + (Number(booking.foodAmt) || 0),
      firstSeen: prev.firstSeen || booking.date,
      lastSeen: booking.date,
      notes: prev.notes || "",
      banned: !!prev.banned,
      source: "counter",
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}
