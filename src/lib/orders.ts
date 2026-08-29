import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import { GST_RATE } from "./constants";
import { todayStr } from "./formatters";
import type { Booking, CartLine, FoodLine, Order, OrderItem, OrderStatus, Station } from "@/types";

const BEVERAGE_HINTS = [
  "beverage", "drink", "water", "lassi", "chaach", "juice", "tea", "coffee", "soda", "cold",
];

/** Beverages go to the bar; everything else to the kitchen. */
export function stationForItem(nameOrCat: string): Station {
  const s = String(nameOrCat || "").toLowerCase();
  return BEVERAGE_HINTS.some((h) => s.includes(h)) ? "bar" : "kitchen";
}

export function cartToOrderItems(cart: (CartLine | FoodLine)[]): OrderItem[] {
  return (cart || []).map((c) => ({
    name: c.name,
    variant: c.variant || null,
    qty: c.qty || 1,
    price: c.price || 0,
    note: c.note || "",
    station: stationForItem(c.cat || c.name),
  }));
}

export function orderAmounts(items: Pick<OrderItem, "qty" | "price">[]) {
  const amount = (items || []).reduce((a, x) => a + (x.qty || 0) * (x.price || 0), 0);
  const gst = Math.round(amount * GST_RATE);
  return { amount, gst, total: amount + gst };
}

/** Next daily KOT number from counters/{date}.kot, transactional where available. */
export async function nextKot(dateStr: string): Promise<number> {
  const ref = doc(db(), "counters", dateStr);
  try {
    return await runTransaction(db(), async (tx) => {
      const snap = await tx.get(ref);
      const next = (snap.exists() ? Number(snap.data().kot) || 0 : 0) + 1;
      tx.set(ref, { kot: next, date: dateStr }, { merge: true });
      return next;
    });
  } catch {
    await setDoc(ref, { kot: increment(1), date: dateStr }, { merge: true });
    const snap = await getDoc(ref);
    return Number(snap.data()?.kot) || 1;
  }
}

export interface NewOrder {
  bookingId?: string | null;
  uid?: string | null;
  resourceId?: string | null;
  resource?: string;
  table?: string;
  items: OrderItem[];
  date?: string;
  kot?: number;
  status?: OrderStatus;
  source?: string;
}

export async function createOrder(payload: NewOrder): Promise<Order> {
  const date = payload.date || todayStr();
  const items = payload.items || [];
  const { amount, gst } = orderAmounts(items);
  const kot = payload.kot || (await nextKot(date));
  const stations = [...new Set(items.map((i) => i.station || "kitchen"))];
  // Mixed tickets land in the kitchen queue; the per-item badge shows the bar lines.
  const station: Station = stations.length === 1 ? (stations[0] as Station) : "kitchen";

  const body = {
    bookingId: payload.bookingId ?? null,
    uid: payload.uid ?? null,
    resourceId: payload.resourceId ?? null,
    resource: payload.resource || payload.table || "",
    kot,
    items,
    amount,
    gst,
    status: payload.status || ("placed" as OrderStatus),
    date,
    placedAt: serverTimestamp(),
    readyAt: null,
    servedAt: null,
    station,
    source: payload.source || "web",
  };
  const ref = await addDoc(collection(db(), "orders"), body);
  return { id: ref.id, ...body } as unknown as Order;
}

const STAMP: Partial<Record<OrderStatus, string>> = { ready: "readyAt", served: "servedAt" };

export async function setOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const patch: Record<string, unknown> = { status };
  const stamp = STAMP[status];
  if (stamp) patch[stamp] = serverTimestamp();
  await updateDoc(doc(db(), "orders", orderId), patch);
}

export const ORDER_FLOW: OrderStatus[] = ["placed", "preparing", "ready", "served"];

export function nextOrderStatus(status: OrderStatus): OrderStatus | null {
  const i = ORDER_FLOW.indexOf(status);
  return i >= 0 && i < ORDER_FLOW.length - 1 ? ORDER_FLOW[i + 1]! : null;
}

/** One-shot migration of legacy booking.food arrays into orders/. */
export async function migrateFoodArraysToOrders(bookings: Booking[]): Promise<number> {
  let created = 0;
  for (const b of bookings || []) {
    const food = b.food || [];
    if (!food.length || !b.id) continue;
    try {
      const existing = await getDocs(
        query(collection(db(), "orders"), where("bookingId", "==", b.id)),
      );
      if (!existing.empty) continue;
    } catch {
      /* index may still be building — skip the dedupe check rather than double-write */
      continue;
    }
    const items = cartToOrderItems(food);
    const { amount, gst } = orderAmounts(items);
    await addDoc(collection(db(), "orders"), {
      bookingId: b.id,
      uid: b.uid ?? null,
      resourceId: b.resourceId ?? null,
      resource: b.table || "",
      kot: 0,
      items,
      amount: typeof b.foodAmt === "number" ? b.foodAmt : amount,
      gst: typeof b.gst === "number" ? b.gst : gst,
      status: "served",
      date: b.date || todayStr(),
      placedAt: serverTimestamp(),
      readyAt: serverTimestamp(),
      servedAt: serverTimestamp(),
      station: "kitchen",
      source: "migration",
    });
    created++;
  }
  return created;
}
