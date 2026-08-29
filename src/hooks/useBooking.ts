import { useCallback, useEffect, useMemo, useState } from "react";
import { CLOSE_H, LAST_START, OPEN_H } from "@/lib/constants";
import { defaultBookDate, todayStr } from "@/lib/formatters";
import { dayBookings } from "@/lib/bookings";
import { tableCharge } from "@/lib/pricing";
import { isLounge } from "@/lib/resources";
import type { Booking, RateRule, Resource } from "@/types";

export interface BookingDraft {
  resource: Resource | null;
  date: string;
  startH: number | null;
  hours: number;
  guests: number;
}

export interface SlotOption {
  h: number;
  disabled: boolean;
}

export interface BookingState extends BookingDraft {
  slots: SlotOption[];
  taken: Pick<Booking, "startH" | "hours">[];
  loadingSlots: boolean;
  charge: ReturnType<typeof tableCharge>;
  /** Non-empty when the current selection cannot be booked. */
  warning: string;
  canBook: boolean;
  setResource: (r: Resource) => void;
  setDate: (d: string) => void;
  setStartH: (h: number | null) => void;
  setHours: (h: number) => void;
  setGuests: (g: number) => void;
  refreshSlots: () => Promise<void>;
}

const overlaps = (
  startH: number,
  hours: number,
  taken: Pick<Booking, "startH" | "hours">[],
): boolean => taken.some((b) => startH < b.startH + b.hours && b.startH < startH + hours);

export function useBooking(resources: Resource[], rateRules: RateRule[]): BookingState {
  const [resource, setResourceState] = useState<Resource | null>(null);
  const [date, setDate] = useState(defaultBookDate);
  const [startH, setStartH] = useState<number | null>(null);
  const [hours, setHoursState] = useState(1);
  const [guests, setGuests] = useState(4);
  const [taken, setTaken] = useState<Pick<Booking, "startH" | "hours">[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Default to the first active resource once they load.
  useEffect(() => {
    if (!resource && resources.length) setResourceState(resources[0]!);
  }, [resources, resource]);

  const refreshSlots = useCallback(async () => {
    if (!resource) return;
    setLoadingSlots(true);
    const list = await dayBookings(resource.name, date);
    setTaken(list);
    setLoadingSlots(false);
  }, [resource, date]);

  useEffect(() => {
    void refreshSlots();
  }, [refreshSlots]);

  const slots = useMemo<SlotOption[]>(() => {
    const now = new Date();
    const isToday = date === todayStr();
    const nowH = now.getHours() + now.getMinutes() / 60;
    const out: SlotOption[] = [];
    for (let h = OPEN_H; h <= LAST_START; h++) {
      const past = isToday && h <= nowH - 1;
      const busy = taken.some((b) => h >= b.startH && h < b.startH + b.hours);
      out.push({ h, disabled: past || busy });
    }
    return out;
  }, [date, taken]);

  // Drop a selection that a refresh has just invalidated.
  useEffect(() => {
    if (startH === null) return;
    if (slots.find((s) => s.h === startH)?.disabled) setStartH(null);
  }, [slots, startH]);

  const setResource = useCallback((r: Resource) => {
    setResourceState(r);
    setStartH(null);
    setHoursState((h) => Math.min(Math.max(h, r.minHours || 1), r.maxHours || 4));
    if (isLounge(r)) setGuests((g) => Math.min(Math.max(g, r.minGuests ?? 2), r.maxGuests ?? 8));
  }, []);

  const setHours = useCallback(
    (h: number) => {
      const min = resource?.minHours || 1;
      const max = resource?.maxHours || 4;
      setHoursState(Math.min(Math.max(h, min), max));
    },
    [resource],
  );

  const charge = useMemo(
    () => tableCharge(date, startH, hours, resource, rateRules),
    [date, startH, hours, resource, rateRules],
  );

  const warning = useMemo(() => {
    if (startH === null) return "";
    if (startH + hours > CLOSE_H) {
      return "We close at 2 am — latest finish is 2:00 am. Start earlier or shorten the duration.";
    }
    if (overlaps(startH, hours, taken)) {
      return "That duration runs into another booking — shorten it or pick a different start time.";
    }
    return "";
  }, [startH, hours, taken]);

  return {
    resource,
    date,
    startH,
    hours,
    guests,
    slots,
    taken,
    loadingSlots,
    charge,
    warning,
    canBook: startH !== null && !warning && !!resource,
    setResource,
    setDate,
    setStartH,
    setHours,
    setGuests,
    refreshSlots,
  };
}

export { overlaps };
