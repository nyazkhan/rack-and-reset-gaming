import { GST_RATE } from "./constants";
import { shiftDate, todayStr } from "./formatters";
import type { Booking, Order } from "@/types";

export type RangePreset = "today" | "7d" | "30d" | "month" | "custom";

export interface DateRange {
  from: string;
  to: string;
}

export function presetRange(p: RangePreset, today = todayStr()): DateRange {
  switch (p) {
    case "today":
      return { from: today, to: today };
    case "7d":
      return { from: shiftDate(today, -6), to: today };
    case "30d":
      return { from: shiftDate(today, -29), to: today };
    case "month": {
      const d = new Date(today + "T12:00");
      const first = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
      return { from: first, to: today };
    }
    default:
      return { from: today, to: today };
  }
}

export const daysInclusive = (from: string, to: string): number => {
  const a = new Date(from + "T12:00").getTime();
  const b = new Date(to + "T12:00").getTime();
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1);
};

/** The equally long window immediately before `range`, for period comparison. */
export function previousRange({ from, to }: DateRange): DateRange {
  const n = daysInclusive(from, to);
  return { from: shiftDate(from, -n), to: shiftDate(from, -1) };
}

export const inRange = (b: Booking, { from, to }: DateRange): boolean =>
  !!b.date && b.date >= from && b.date <= to;

export const isActive = (b: Booking): boolean =>
  b.status !== "cancelled" && b.status !== "noshow";

export const foodTotal = (b: Booking): number =>
  typeof b.foodAmt === "number"
    ? b.foodAmt
    : (b.food || []).reduce((a, f) => a + (f.qty || 0) * (f.price || 0), 0);

export const tableTotal = (b: Booking): number =>
  typeof b.tableAmt === "number" ? b.tableAmt : (b.rate || 0) * (b.hours || 0);

export const isPaid = (b: Booking): boolean =>
  b.paid === true || b.payMethod === "online" || b.status === "completed";

export interface Metrics {
  live: Booking[];
  cancelled: Booking[];
  noshow: Booking[];
  rev: number;
  food: number;
  table: number;
  hrs: number;
  gst: number;
  guests: number;
  done: number;
  confirmed: number;
  withFood: number;
  /** % of live bookings that also ordered food. */
  attach: number;
  cancelRate: number;
  avg: number;
}

export function metrics(rows: Booking[]): Metrics {
  const live = rows.filter(isActive);
  const cancelled = rows.filter((b) => b.status === "cancelled");
  const noshow = rows.filter((b) => b.status === "noshow");
  const withFood = live.filter((b) => foodTotal(b) > 0);
  const totalAll = rows.length || 1;
  const rev = live.reduce((a, b) => a + (b.total || 0), 0);

  return {
    live,
    cancelled,
    noshow,
    rev,
    food: live.reduce((a, b) => a + foodTotal(b), 0),
    table: live.reduce((a, b) => a + tableTotal(b), 0),
    hrs: live.reduce((a, b) => a + (b.hours || 0), 0),
    gst: live.reduce((a, b) => a + (b.gst || 0), 0),
    guests: live.reduce((a, b) => a + (b.guests || 0), 0),
    done: live.filter((b) => b.status === "completed").length,
    confirmed: live.filter((b) => b.status === "confirmed").length,
    withFood: withFood.length,
    attach: live.length ? Math.round((withFood.length / live.length) * 100) : 0,
    cancelRate: Math.round((cancelled.length / totalAll) * 100),
    avg: live.length ? rev / live.length : 0,
  };
}

/** Percentage change, or null when there is no baseline to compare against. */
export const delta = (cur: number, prev: number): number | null =>
  prev === 0 ? null : ((cur - prev) / prev) * 100;

export interface DayPoint {
  date: string;
  rev: number;
  bookings: number;
}

export function revenueByDay(rows: Booking[], { from, to }: DateRange): DayPoint[] {
  const days = daysInclusive(from, to);
  const points: DayPoint[] = [];
  for (let i = 0; i < days; i++) {
    const date = shiftDate(from, i);
    const on = rows.filter((b) => b.date === date && isActive(b));
    points.push({
      date,
      rev: on.reduce((a, b) => a + (b.total || 0), 0),
      bookings: on.length,
    });
  }
  return points;
}

/** Bookings per weekday × hour, for the occupancy heatmap. */
export function heatmap(rows: Booking[]): { grid: number[][]; max: number } {
  const grid = Array.from({ length: 7 }, () => Array<number>(16).fill(0));
  let max = 0;
  for (const b of rows) {
    if (!isActive(b) || !b.date) continue;
    const wd = new Date(b.date + "T12:00").getDay();
    for (let k = 0; k < (b.hours || 0); k++) {
      const h = Math.floor(b.startH + k);
      const col = h - 10;
      if (col < 0 || col > 15) continue;
      const row = grid[wd]!;
      row[col] = (row[col] ?? 0) + 1;
      if (row[col]! > max) max = row[col]!;
    }
  }
  return { grid, max };
}

export interface ItemStat {
  name: string;
  qty: number;
  rev: number;
}

export function topItems(orders: Order[], bookings: Booking[]): ItemStat[] {
  const by: Record<string, ItemStat> = {};
  const bump = (name: string, qty: number, price: number) => {
    const key = name || "Unnamed";
    const s = (by[key] ??= { name: key, qty: 0, rev: 0 });
    s.qty += qty;
    s.rev += qty * price;
  };
  for (const o of orders) {
    for (const it of o.items || []) bump(it.name, it.qty || 0, it.price || 0);
  }
  // Legacy bookings carried a food array before orders/ existed.
  if (!orders.length) {
    for (const b of bookings) {
      for (const f of b.food || []) bump(f.name, f.qty || 0, f.price || 0);
    }
  }
  return Object.values(by);
}

export interface GstSummary {
  foodNet: number;
  gst: number;
  cgst: number;
  sgst: number;
  tableNet: number;
  gross: number;
}

/** GST is charged on food only; the table charge is not taxed here. */
export function gstSummary(rows: Booking[]): GstSummary {
  const live = rows.filter(isActive);
  const foodNet = live.reduce((a, b) => a + foodTotal(b), 0);
  const gst = live.reduce(
    (a, b) => a + (typeof b.gst === "number" ? b.gst : Math.round(foodTotal(b) * GST_RATE)),
    0,
  );
  const tableNet = live.reduce((a, b) => a + tableTotal(b), 0);
  return {
    foodNet,
    gst,
    cgst: Math.round(gst / 2),
    sgst: gst - Math.round(gst / 2),
    tableNet,
    gross: live.reduce((a, b) => a + (b.total || 0), 0),
  };
}
