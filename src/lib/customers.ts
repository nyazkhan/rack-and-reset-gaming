import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { db, isDemo } from "@/services/firebase";
import { LOYALTY_VISITS_PER_CREDIT } from "./constants";
import { todayStr } from "./formatters";
import type { Booking, Customer } from "@/types";

export interface CustomerMeta {
  email?: string;
  name?: string;
  phone?: string;
}

export interface CustomerSync extends Customer {
  bookings: Booking[];
}

/**
 * Recompute customers/{uid} from that user's bookings. Staff-owned fields
 * (notes, banned, membership, loyaltyRedeemed) are preserved.
 */
export async function syncCustomerProfile(
  uid: string,
  meta: CustomerMeta = {},
): Promise<CustomerSync | null> {
  if (!uid || isDemo()) return null;

  const snap = await getDocs(query(collection(db(), "bookings"), where("uid", "==", uid)));
  const bookings = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking);
  const active = bookings.filter((b) => b.status !== "cancelled");

  let totalSpend = 0;
  let totalHours = 0;
  let foodSpend = 0;
  let visits = 0;
  const itemCounts: Record<string, number> = {};
  const resourceCounts: Record<string, number> = {};
  let first: string | null = null;
  let last: string | null = null;
  let lastPhone = "";
  let lastName = "";
  let lastEmail = "";

  for (const b of active) {
    visits++;
    totalSpend += Number(b.total) || 0;
    totalHours += Number(b.hours) || 0;
    foodSpend += Number(b.foodAmt) || 0;
    if (b.phone) lastPhone = b.phone;
    if (b.name) lastName = b.name;
    if (b.email) lastEmail = b.email;
    const d = b.date || "";
    if (d && (!first || d < first)) first = d;
    if (d && (!last || d > last)) last = d;
    const rid = b.resourceId || b.table || "";
    if (rid) resourceCounts[rid] = (resourceCounts[rid] || 0) + 1;
    for (const f of b.food || []) {
      if (f.name) itemCounts[f.name] = (itemCounts[f.name] || 0) + (f.qty || 1);
    }
  }

  const top = (counts: Record<string, number>) =>
    Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const ref = doc(db(), "customers", uid);
  const existing = await getDoc(ref);
  const prev = (existing.exists() ? existing.data() : {}) as Partial<Customer>;

  const paidVisits = bookings.filter(
    (b) =>
      b.status === "completed" ||
      (b.status === "confirmed" && (b.paid === true || b.payMethod === "online")),
  ).length;

  const earned = Math.floor(paidVisits / LOYALTY_VISITS_PER_CREDIT);
  const redeemed = Number(prev.loyaltyRedeemed) || 0;

  const body = {
    email: meta.email || lastEmail || prev.email || "",
    name: meta.name || lastName || prev.name || "",
    phone: meta.phone || lastPhone || prev.phone || "",
    visits,
    totalSpend,
    totalHours,
    foodSpend,
    favouriteResourceId: top(resourceCounts),
    favouriteItem: top(itemCounts),
    firstSeen: prev.firstSeen || first || todayStr(),
    lastSeen: last || todayStr(),
    notes: prev.notes || "",
    banned: !!prev.banned,
    membership: prev.membership || "none",
    notifySms: prev.notifySms !== false,
    notifyWhatsApp: prev.notifyWhatsApp !== false,
    paidVisits,
    loyaltyEarned: earned,
    loyaltyRedeemed: redeemed,
    loyaltyCredits: Math.max(0, earned - redeemed),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, body, { merge: true });
  return { ...body, id: uid, bookings } as unknown as CustomerSync;
}

/** Staff redeems one loyalty free-hour credit. */
export async function redeemLoyaltyCredit(uid: string): Promise<number> {
  const ref = doc(db(), "customers", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("Customer not found");
  const c = snap.data() as Customer;
  const credits = Number(c.loyaltyCredits) || 0;
  if (credits < 1) throw new Error("No loyalty credits left");
  await setDoc(
    ref,
    { loyaltyRedeemed: (Number(c.loyaltyRedeemed) || 0) + 1, loyaltyCredits: credits - 1 },
    { merge: true },
  );
  return credits - 1;
}

export async function setCustomerFields(
  uid: string,
  patch: Partial<Customer>,
): Promise<void> {
  await setDoc(doc(db(), "customers", uid), { ...patch, updatedAt: serverTimestamp() }, { merge: true });
}

/** Light refresh after a fresh booking; the dashboard sync corrects any drift. */
export async function upsertCustomerFromBooking(booking: Booking): Promise<void> {
  const uid = booking.uid;
  if (!uid) return;
  await syncCustomerProfile(uid, {
    email: booking.email || "",
    name: booking.name || "",
    phone: booking.phone || "",
  });
}

/** Admin one-shot: rebuild every customer profile from the bookings collection. */
export async function backfillCustomersFromBookings(bookings: Booking[]): Promise<number> {
  const uids = new Set(bookings.map((b) => b.uid).filter(Boolean) as string[]);
  for (const uid of uids) await syncCustomerProfile(uid);
  return uids.size;
}
