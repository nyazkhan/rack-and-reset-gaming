import { MENU_SEED } from "./menuSeed";
import { shiftDate, todayStr } from "./formatters";
import { CLOSE_H, OPEN_H } from "./constants";
import { stationForItem } from "./orders";
import type { Booking, Customer, MenuDoc, Order } from "@/types";
import type { RoleDoc } from "@/hooks/useAdminData";

/**
 * Sample data for preview mode, so every surface is explorable without
 * Firebase. Every booking's `total` must equal tableAmt + foodAmt + gst —
 * otherwise the day-closing and GST reports do not foot, and preview mode
 * stops being trustworthy for checking those reports.
 */
/**
 * Today's sample sessions are anchored to the clock, not to fixed evening
 * hours — otherwise the preview floor looks empty every afternoon and the
 * counter screen cannot be rehearsed.
 */
function demoHours() {
  const n = new Date();
  let now = n.getHours() + (n.getMinutes() >= 30 ? 0.5 : 0);
  if (now < OPEN_H) now += 24;
  const clamp = (h: number) => Math.min(Math.max(h, OPEN_H), CLOSE_H - 2);
  return {
    /** Started an hour ago — in play, with food on the tab. */
    running: clamp(Math.floor(now) - 1),
    /** Started just now. */
    fresh: clamp(Math.floor(now)),
    /** Starts in two hours. */
    later: clamp(Math.floor(now) + 2),
    /** Ran out an hour ago and nobody settled it. */
    overdue: clamp(Math.floor(now) - 3),
  };
}

export function demoBookings(): Booking[] {
  const t = todayStr();
  const h = demoHours();
  const d1 = shiftDate(t, -1);
  const d2 = shiftDate(t, -2);
  const d3 = shiftDate(t, -3);

  const base = {
    uid: null,
    email: "",
    resourceId: null,
    discount: 0,
    payMethod: "venue" as const,
    source: "demo",
  };

  return [
    { ...base, id: "b1", code: "RR-4821", name: "Rohan", phone: "9876500000", table: "Snooker · Table 1", resourceId: "snooker-1", date: t, startH: h.running, hours: 2, rate: 300, total: 749, tableAmt: 600, foodAmt: 142, gst: 7, status: "confirmed", food: [{ name: "Butter Paneer Bowl", qty: 1, price: 219 }, { name: "Cold Coffee", qty: 2, price: 119 }] },
    { ...base, id: "b2", code: "RR-1097", name: "Aisha", phone: "9811100000", table: "Pool · Table 1", resourceId: "pool-1", date: t, startH: h.fresh, hours: 2, rate: 200, total: 400, tableAmt: 400, foodAmt: 0, gst: 0, status: "confirmed", food: [] },
    { ...base, id: "b3", code: "RR-2201", name: "Vikram", phone: "9900000000", table: "Atmosphere · Lounge 1", resourceId: "lounge-1", date: t, startH: h.later, hours: 3, rate: 200, guests: 5, total: 749, tableAmt: 600, foodAmt: 142, gst: 7, status: "confirmed", food: [{ name: "Whole Wheat Momos", qty: 2, price: 149 }] },
    { ...base, id: "b4", code: "RR-8812", name: "Neha", phone: "", table: "PlayStation · Station 1", resourceId: "ps-1", date: d1, startH: 16, hours: 2, rate: 150, total: 449, tableAmt: 300, foodAmt: 142, gst: 7, status: "completed", food: [{ name: "Laphing", qty: 1, price: 139 }, { name: "Masala Chaach", qty: 1, price: 79 }] },
    { ...base, id: "b5", code: "RR-4410", name: "Arjun", phone: "", table: "Pool · Table 2", resourceId: "pool-2", date: d1, startH: 21, hours: 1, rate: 200, total: 200, tableAmt: 200, foodAmt: 0, gst: 0, status: "completed", food: [] },
    { ...base, id: "b6", code: "RR-3309", name: "Priya", phone: "", table: "Snooker · Table 1", resourceId: "snooker-1", date: d2, startH: 17, hours: 2, rate: 300, total: 918, tableAmt: 600, foodAmt: 303, gst: 15, status: "completed", food: [{ name: "Butter Chicken Bowl", qty: 1, price: 269 }, { name: "Mozzarella Cheese Sticks", qty: 1, price: 179 }] },
    { ...base, id: "b7", code: "RR-1190", name: "Kabir", phone: "", table: "Atmosphere · Lounge 2", resourceId: "lounge-2", date: d2, startH: 19, hours: 2, rate: 200, guests: 4, total: 400, tableAmt: 400, foodAmt: 0, gst: 0, status: "cancelled", food: [] },
    { ...base, id: "b8", code: "RR-7721", name: "Sara", phone: "", table: "PlayStation · Station 2", resourceId: "ps-2", date: d3, startH: 15, hours: 3, rate: 150, total: 569, tableAmt: 450, foodAmt: 113, gst: 6, status: "completed", food: [{ name: "Peach Iced Tea", qty: 2, price: 99 }] },
    { ...base, id: "b10", code: "WLK-311", name: "Imran", phone: "9812200000", table: "PlayStation · Station 1", resourceId: "ps-1", date: t, startH: h.overdue, hours: 2, rate: 150, total: 300, tableAmt: 300, foodAmt: 0, gst: 0, status: "confirmed", food: [] },
    { ...base, id: "b9", code: "WLK-207", name: "Walk-in", phone: "", table: "Pool · Table 2", resourceId: "pool-2", date: t, startH: 12, hours: 2, rate: 200, total: 530, tableAmt: 300, foodAmt: 219, gst: 11, status: "completed", paid: true, payMethod: "cash", settledAt: new Date(Date.now() - 95 * 60_000), food: [] },
    { ...base, id: "b11", code: "WLK-118", name: "Deepak", phone: "9873400000", table: "Snooker · Table 2", resourceId: "snooker-2", date: t, startH: 13, hours: 1, rate: 300, total: 519, tableAmt: 300, foodAmt: 209, gst: 10, status: "completed", paid: true, payMethod: "upi", settledAt: new Date(Date.now() - 40 * 60_000), food: [{ name: "Butter Paneer Bowl", qty: 1, price: 209 }] },
  ] as Booking[];
}

export function demoOrders(): Order[] {
  const t = todayStr();
  const ago = (mins: number) => Date.now() - mins * 60_000;
  const line = (name: string, qty: number, price: number, cat: string) => ({
    name,
    variant: null,
    qty,
    price,
    note: "",
    station: stationForItem(cat),
  });

  return [
    { id: "o1", bookingId: "b1", uid: null, resourceId: "snooker-1", resource: "Snooker · Table 1", kot: 41, items: [line("Butter Paneer Bowl", 1, 219, "indian"), line("Cold Coffee", 2, 119, "beverages")], amount: 457, gst: 23, status: "placed", date: t, placedAt: ago(4), station: "kitchen", source: "demo" },
    { id: "o2", bookingId: "b3", uid: null, resourceId: "lounge-1", resource: "Atmosphere · Lounge 1", kot: 42, items: [line("Whole Wheat Momos", 2, 149, "appetizers")], amount: 298, gst: 15, status: "preparing", date: t, placedAt: ago(15), station: "kitchen", source: "demo" },
    { id: "o3", bookingId: "b2", uid: null, resourceId: "pool-1", resource: "Pool · Table 1", kot: 43, items: [line("Peach Iced Tea", 2, 99, "beverages")], amount: 198, gst: 10, status: "ready", date: t, placedAt: ago(27), station: "bar", source: "demo" },
    { id: "o4", bookingId: "b9", uid: null, resourceId: "pool-2", resource: "Pool · Table 2", kot: 40, items: [line("Chilli Paneer Bowl", 1, 219, "asian")], amount: 219, gst: 11, status: "served", date: t, placedAt: ago(70), servedAt: ago(45), station: "kitchen", source: "demo" },
  ] as Order[];
}

export function demoMenu(): MenuDoc[] {
  return MENU_SEED.map((m, i) => ({
    id: `m${i}`,
    name: m.n,
    cat: String(m.c),
    pv: m.pv ?? null,
    pc: m.pc ?? null,
    egg: !!m.egg,
    available: true,
    station: stationForItem(String(m.c)),
  }));
}

export function demoCustomers(): Customer[] {
  return [
    { id: "c1", name: "Rohan", email: "rohan@example.com", phone: "9876500000", visits: 14, totalSpend: 9840, totalHours: 26, foodSpend: 2410, notes: "Prefers Table 1 after 7 pm.", banned: false, paidVisits: 12, loyaltyEarned: 1, loyaltyRedeemed: 0, loyaltyCredits: 1, favouriteItem: "Butter Paneer Bowl", favouriteResourceId: "snooker-1", lastSeen: todayStr() },
    { id: "c2", name: "Aisha", email: "aisha@example.com", phone: "9811100000", visits: 6, totalSpend: 3120, totalHours: 11, foodSpend: 640, notes: "", banned: false, paidVisits: 5, loyaltyEarned: 0, loyaltyRedeemed: 0, loyaltyCredits: 0, lastSeen: todayStr() },
    { id: "c3", name: "Vikram", email: "vikram@example.com", phone: "9900000000", visits: 21, totalSpend: 15230, totalHours: 44, foodSpend: 5120, notes: "Books the lounge for the Friday group.", banned: false, paidVisits: 20, loyaltyEarned: 2, loyaltyRedeemed: 1, loyaltyCredits: 1, favouriteItem: "Whole Wheat Momos", favouriteResourceId: "lounge-1", lastSeen: todayStr() },
  ] as Customer[];
}

export function demoRoles(): RoleDoc[] {
  return [
    { id: "c2", role: "kitchen", email: "aisha@example.com", name: "Aisha" },
    { id: "c3", role: "staff", email: "vikram@example.com", name: "Vikram" },
  ];
}
