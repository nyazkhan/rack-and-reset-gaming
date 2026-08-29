import { useEffect, useMemo, useState } from "react";
import { Card, EmptyState, StatusBadge } from "@/components/ui";
import { bookingStart } from "@/lib/bookings";
import { fmtH, inr, todayStr } from "@/lib/formatters";
import type { Booking, Resource } from "@/types";

type FloorState = "free" | "soon" | "busy";

interface Cell {
  resource: Resource;
  state: FloorState;
  current: Booking | null;
  next: Booking | null;
}

/** Live occupancy per resource, recomputed every minute. */
export function FloorTab({
  bookings,
  resources,
}: {
  bookings: Booking[];
  resources: Resource[];
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const cells = useMemo<Cell[]>(() => {
    const today = todayStr();
    const live = bookings.filter((b) => b.date === today && b.status === "confirmed");

    return resources.map((r) => {
      const mine = live
        .filter((b) => b.resourceId === r.id || b.table === r.name)
        .map((b) => ({ b, start: bookingStart(b)?.getTime() ?? 0 }))
        .sort((x, y) => x.start - y.start);

      let current: Booking | null = null;
      let next: Booking | null = null;
      for (const { b, start } of mine) {
        const end = start + (b.hours || 0) * 3_600_000;
        if (now >= start && now < end) current = b;
        else if (start > now && !next) next = b;
      }

      const state: FloorState = current
        ? "busy"
        : next && (bookingStart(next)?.getTime() ?? 0) - now < 45 * 60_000
          ? "soon"
          : "free";

      return { resource: r, state, current, next };
    });
  }, [bookings, resources, now]);

  if (!resources.length) return <EmptyState message="No resources configured yet." />;

  return (
    <div className="floor">
      {cells.map(({ resource, state, current, next }) => (
        <Card key={resource.id} className={`floor__card is-${state}`}>
          <div className="spread">
            <b>{resource.name}</b>
            <StatusBadge
              tone={state === "busy" ? "bad" : state === "soon" ? "warn" : "ok"}
              label={state === "busy" ? "IN PLAY" : state === "soon" ? "SOON" : "FREE"}
            />
          </div>
          <p className="drow__meta">
            {current
              ? `${current.name || "Guest"} · until ${fmtH(current.startH + current.hours)}`
              : next
                ? `Next: ${next.name || "Guest"} at ${fmtH(next.startH)}`
                : `Open · ${inr(resource.rate)}/hr`}
          </p>
        </Card>
      ))}
    </div>
  );
}
