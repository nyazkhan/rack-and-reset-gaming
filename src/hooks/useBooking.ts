import { useCallback, useEffect, useMemo, useState } from "react";
import { defaultBookDate, shiftDate, todayStr } from "@/lib/formatters";
import { tableCharge } from "@/lib/pricing";
import { useAvailability } from "./useAvailability";
import type { SlotOption } from "./useAvailability";
import type { RateRule, Resource, ResourceType } from "@/types";

export type ActivityId = ResourceType;

export interface DayOption {
  date: string;
  label: string;
  /** Distinct resources with at least one bookable start that day. */
  free: number;
  total: number;
}

export interface SlotGroup {
  id: "afternoon" | "evening" | "late";
  label: string;
  hint?: string;
  slots: SlotOption[];
}

export interface BookingState {
  activity: ActivityId;
  date: string;
  hours: number;
  startH: number | null;
  guests: number;
  /** The resource that will be booked — auto-assigned unless overridden. */
  resource: Resource | null;
  /** True when the customer picked the table themselves. */
  manualResource: boolean;

  /** Resources of the current activity, in display order. */
  pool: Resource[];
  slots: SlotOption[];
  groups: SlotGroup[];
  days: DayOption[];
  /** Resources free for the currently selected window. */
  freeNow: Resource[];
  loading: boolean;

  charge: ReturnType<typeof tableCharge>;
  canBook: boolean;

  setActivity: (a: ActivityId) => void;
  setDate: (d: string) => void;
  setHours: (h: number) => void;
  setStartH: (h: number | null) => void;
  setGuests: (g: number) => void;
  setResource: (r: Resource | null) => void;
  refresh: () => Promise<void>;
}

const GROUPS: { id: SlotGroup["id"]; label: string; from: number; to: number; hint?: string }[] = [
  { id: "afternoon", label: "Afternoon", from: 10, to: 16, hint: "Happy hours — 20% off weekdays" },
  { id: "evening", label: "Evening", from: 16, to: 22 },
  { id: "late", label: "Late", from: 22, to: 26, hint: "Last start 1:00 am" },
];

const ORDER: ActivityId[] = ["snooker", "pool", "console", "lounge"];

const dayLabel = (iso: string): string => {
  if (iso === todayStr()) return "Today";
  if (iso === shiftDate(todayStr(), 1)) return "Tomorrow";
  return new Date(iso + "T12:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric" });
};

export interface UseBookingOptions {
  /** Lock the widget to one activity — used by the activity pages. */
  activity?: ActivityId;
  /** How many days the picker offers. */
  days?: number;
}

/**
 * Booking state, asked in the order that keeps it valid: activity, day,
 * duration, then time. Because duration is known before the slot list is
 * built, every enabled slot is genuinely bookable — there is no post-hoc
 * warning to render.
 */
export function useBooking(
  resources: Resource[],
  rateRules: RateRule[],
  options: UseBookingOptions = {},
): BookingState {
  const { activity: locked, days: dayCount = 7 } = options;

  const [activity, setActivityState] = useState<ActivityId>(locked ?? "pool");
  const [date, setDateState] = useState(defaultBookDate);
  const [hours, setHoursState] = useState(2);
  const [startH, setStartH] = useState<number | null>(null);
  const [guests, setGuests] = useState(4);
  const [manual, setManual] = useState<Resource | null>(null);

  const availability = useAvailability(date);

  useEffect(() => {
    if (locked) setActivityState(locked);
  }, [locked]);

  // Resources of the chosen activity. Falls back to whatever exists so an
  // empty type never renders a dead widget.
  const pool = useMemo(() => {
    const mine = resources.filter((r) => r.type === activity);
    if (mine.length) return mine;
    const firstPresent = ORDER.find((a) => resources.some((r) => r.type === a));
    return firstPresent ? resources.filter((r) => r.type === firstPresent) : [];
  }, [resources, activity]);

  // Default the activity to the cheapest type actually on offer, not resources[0].
  useEffect(() => {
    if (locked || !resources.length) return;
    setActivityState((current) => {
      if (resources.some((r) => r.type === current)) return current;
      const cheapest = [...resources].sort((a, b) => a.rate - b.rate)[0];
      return cheapest?.type ?? current;
    });
  }, [resources, locked]);

  const clampHours = useCallback(
    (h: number, list: Resource[]) => {
      const min = Math.min(...list.map((r) => r.minHours || 1), 1);
      const max = Math.max(...list.map((r) => r.maxHours || 4), 1);
      return Math.min(Math.max(h, min || 1), max || 4);
    },
    [],
  );

  const slots = useMemo(
    () => availability.slots(pool, hours),
    [availability, pool, hours],
  );

  // Drop a selection that the current activity/day/duration no longer allows.
  useEffect(() => {
    if (startH === null) return;
    const s = slots.find((x) => x.h === startH);
    if (!s || s.blocked) setStartH(null);
  }, [slots, startH]);

  const freeNow = useMemo(() => {
    if (startH === null) return [];
    return slots.find((s) => s.h === startH)?.free ?? [];
  }, [slots, startH]);

  // A manual pick survives only while that table is still free for the window.
  const resource = useMemo(() => {
    if (startH === null) return null;
    if (manual && freeNow.some((r) => r.id === manual.id)) return manual;
    return freeNow[0] ?? null;
  }, [manual, freeNow, startH]);

  useEffect(() => {
    if (manual && startH !== null && !freeNow.some((r) => r.id === manual.id)) setManual(null);
  }, [manual, freeNow, startH]);

  const groups = useMemo<SlotGroup[]>(
    () =>
      GROUPS.map((g) => ({
        id: g.id,
        label: g.label,
        hint: g.hint,
        slots: slots.filter((s) => s.h >= g.from && s.h < g.to),
      })).filter((g) => g.slots.length > 0),
    [slots],
  );

  const days = useMemo<DayOption[]>(() => {
    const today = todayStr();
    // Only the selected day has real counts loaded; others show capacity so the
    // strip never lies about availability it has not fetched.
    return Array.from({ length: dayCount }, (_, i) => {
      const d = shiftDate(today, i);
      return {
        date: d,
        label: dayLabel(d),
        free: d === date ? availability.openCount(pool, hours) : pool.length,
        total: pool.length,
      };
    });
  }, [dayCount, date, availability, pool, hours]);

  // Before a time is picked there is no assigned table, so price the
  // projection off the cheapest one in the pool — otherwise the summary shows
  // a line item with a zero total.
  const priceAgainst = useMemo(
    () => resource ?? [...pool].sort((a, b) => a.rate - b.rate)[0] ?? null,
    [resource, pool],
  );

  const charge = useMemo(
    () => tableCharge(date, startH, hours, priceAgainst, rateRules),
    [date, startH, hours, priceAgainst, rateRules],
  );

  const setActivity = useCallback(
    (a: ActivityId) => {
      setActivityState(a);
      setManual(null);
      const list = resources.filter((r) => r.type === a);
      if (list.length) setHoursState((h) => clampHours(h, list));
      if (a === "lounge") {
        const min = Math.min(...list.map((r) => r.minGuests ?? 2));
        const max = Math.max(...list.map((r) => r.maxGuests ?? 8));
        setGuests((g) => Math.min(Math.max(g, min), max));
      }
    },
    [resources, clampHours],
  );

  // The manual pick is deliberately kept across a date change — the effect
  // above drops it only if that exact table is busy on the new day, so someone
  // comparing Saturday with Sunday does not silently lose the table they chose.
  const setDate = useCallback((d: string) => setDateState(d), []);

  const setHours = useCallback(
    (h: number) => setHoursState(clampHours(h, pool)),
    [clampHours, pool],
  );

  return {
    activity,
    date,
    hours,
    startH,
    guests,
    resource,
    manualResource: !!manual,
    pool,
    slots,
    groups,
    days,
    freeNow,
    loading: availability.loading,
    charge,
    canBook: startH !== null && !!resource,
    setActivity,
    setDate,
    setHours,
    setStartH,
    setGuests,
    setResource: setManual,
    refresh: availability.reload,
  };
}
