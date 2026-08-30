import { LAST_START, OPEN_H } from "./constants";

export const pad = (n: number): string => String(n).padStart(2, "0");

export const inr = (n: number | undefined | null): string =>
  "₹" + Math.round(n || 0).toLocaleString("en-IN");

/** Venue hours run past midnight — 25 renders as "1:00 am". */
export const fmtH = (h: number): string => {
  const m = (h % 1) * 60;
  const hh = Math.floor(h) % 24;
  const ap = hh >= 12 ? "pm" : "am";
  const d = hh % 12 || 12;
  return d + (m ? ":30" : ":00") + " " + ap;
};

const isoOf = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayStr = (): string => isoOf(new Date());

/**
 * The trading day, which is not the calendar day. The venue runs to 2 am, so
 * anything between midnight and opening still belongs to the night before — a
 * table seated at 11 pm and settled at 12:30 am is one night's business, and
 * the counter must keep showing it after the calendar date rolls over.
 */
export const venueDayStr = (now = new Date()): string => {
  if (now.getHours() >= OPEN_H) return isoOf(now);
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return isoOf(d);
};

export const shiftDate = (iso: string, delta: number): string => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + delta);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const dateLabel = (iso: string): string =>
  iso === todayStr()
    ? "Today"
    : new Date(iso + "T12:00").toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });

/** Once today's last start (1 am) has passed, default the picker to tomorrow. */
export const defaultBookDate = (): string => {
  const now = new Date();
  const nowH = now.getHours() + now.getMinutes() / 60;
  if (LAST_START <= nowH - 1) return shiftDate(todayStr(), 1);
  return todayStr();
};

export const initials = (name: string): string =>
  (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

/** Minutes elapsed since a Firestore Timestamp | Date | millis value. */
export const minutesSince = (ts: unknown): number => {
  if (!ts) return 0;
  let ms: number;
  if (typeof ts === "number") ms = ts;
  else if (ts instanceof Date) ms = ts.getTime();
  else if (typeof (ts as { toMillis?: () => number }).toMillis === "function")
    ms = (ts as { toMillis: () => number }).toMillis();
  else if (typeof (ts as { seconds?: number }).seconds === "number")
    ms = (ts as { seconds: number }).seconds * 1000;
  else return 0;
  return Math.max(0, Math.round((Date.now() - ms) / 60000));
};

export const toDate = (ts: unknown): Date | null => {
  if (!ts) return null;
  if (ts instanceof Date) return ts;
  if (typeof ts === "number") return new Date(ts);
  if (typeof (ts as { toDate?: () => Date }).toDate === "function")
    return (ts as { toDate: () => Date }).toDate();
  if (typeof (ts as { seconds?: number }).seconds === "number")
    return new Date((ts as { seconds: number }).seconds * 1000);
  return null;
};
