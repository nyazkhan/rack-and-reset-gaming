import { useCallback, useEffect, useMemo, useState } from "react";
import { CLOSE_H, LAST_START, OPEN_H } from "@/lib/constants";
import { todayStr } from "@/lib/formatters";
import { dayBookingsAll } from "@/lib/bookings";
import type { Slot } from "@/lib/bookings";
import type { Resource } from "@/types";

export interface SlotOption {
  /** Start hour on the venue clock — 25 is 1 am. */
  h: number;
  /** Resources of the chosen activity free for the whole requested duration. */
  free: Resource[];
  /** The one that gets booked unless the customer picks another. */
  pick: Resource | null;
  /** Why it cannot be booked. Empty when it can. */
  blocked: "" | "past" | "booked" | "late";
}

export interface Availability {
  byTable: Map<string, Slot[]>;
  loading: boolean;
  reload: () => Promise<void>;
  /** True when a resource has no confirmed booking overlapping [startH, +hours). */
  isFree: (resource: Resource, startH: number, hours: number) => boolean;
  /** Resources of `type` free for that whole window, in display order. */
  freeAt: (resources: Resource[], startH: number, hours: number) => Resource[];
  /** The full day for one activity at one duration. */
  slots: (resources: Resource[], hours: number) => SlotOption[];
  /** How many distinct resources have at least one bookable start today. */
  openCount: (resources: Resource[], hours: number) => number;
}

const overlaps = (startH: number, hours: number, taken: Slot[]): boolean =>
  taken.some((b) => startH < b.startH + b.hours && b.startH < startH + hours);

/**
 * One Firestore read per date gives availability for the whole venue, so
 * switching activity or table costs nothing and the UI can show how many
 * tables are free at each hour rather than just whether one specific table is.
 */
export function useAvailability(date: string): Availability {
  const [byTable, setByTable] = useState<Map<string, Slot[]>>(new Map());
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    const map = await dayBookingsAll(date);
    setByTable(map);
    setLoading(false);
  }, [date]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    void dayBookingsAll(date).then((map) => {
      if (!alive) return;
      setByTable(map);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [date]);

  const isFree = useCallback(
    (resource: Resource, startH: number, hours: number) =>
      !overlaps(startH, hours, byTable.get(resource.name) ?? []),
    [byTable],
  );

  const freeAt = useCallback(
    (resources: Resource[], startH: number, hours: number) =>
      resources.filter((r) => isFree(r, startH, hours)),
    [isFree],
  );

  const slots = useCallback(
    (resources: Resource[], hours: number): SlotOption[] => {
      const now = new Date();
      const isToday = date === todayStr();
      // An hour is "past" once it started; the legacy rule allowed a 1h grace.
      const nowH = now.getHours() + now.getMinutes() / 60;
      const out: SlotOption[] = [];

      for (let h = OPEN_H; h <= LAST_START; h++) {
        // Duration is known before times are drawn, so a slot that would run
        // past close is dead here rather than warned about after selection.
        if (h + hours > CLOSE_H) {
          out.push({ h, free: [], pick: null, blocked: "late" });
          continue;
        }
        if (isToday && h <= nowH - 1) {
          out.push({ h, free: [], pick: null, blocked: "past" });
          continue;
        }
        const free = freeAt(resources, h, hours);
        out.push({
          h,
          free,
          pick: free[0] ?? null,
          blocked: free.length ? "" : "booked",
        });
      }
      return out;
    },
    [date, freeAt],
  );

  const openCount = useCallback(
    (resources: Resource[], hours: number) => {
      const ids = new Set<string>();
      for (const s of slots(resources, hours)) {
        for (const r of s.free) ids.add(r.id);
      }
      return ids.size;
    },
    [slots],
  );

  return useMemo(
    () => ({ byTable, loading, reload, isFree, freeAt, slots, openCount }),
    [byTable, loading, reload, isFree, freeAt, slots, openCount],
  );
}

export { overlaps };
