import { useState } from "react";
import { Chip, Skeleton } from "@/components/ui";
import { fmtH, inr } from "@/lib/formatters";
import { isLounge } from "@/lib/resources";
import type { BookingState } from "@/hooks/useBooking";
import type { ActivityId } from "@/hooks/useBooking";
import type { Resource } from "@/types";

export const ACTIVITY_LABEL: Record<ActivityId, string> = {
  snooker: "Snooker",
  pool: "Pool",
  console: "PlayStation",
  lounge: "Lounge",
};

const ORDER: ActivityId[] = ["snooker", "pool", "console", "lounge"];

export function Step({
  n,
  label,
  children,
}: {
  n: number;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bstep">
      <div className="bstep__head">
        <span className="bstep__n">{n}</span>
        <span className="bstep__label">{label}</span>
      </div>
      {children}
    </div>
  );
}

/** Activity chips with the cheapest rate of that type. Hidden when locked. */
export function ActivityChips({ bk, resources }: { bk: BookingState; resources: Resource[] }) {
  const types = ORDER.filter((t) => resources.some((r) => r.type === t));
  if (types.length < 2) return null;

  return (
    <div className="row gap-8 wrapf">
      {types.map((t) => {
        const from = Math.min(...resources.filter((r) => r.type === t).map((r) => r.rate));
        return (
          <Chip key={t} active={bk.activity === t} onClick={() => bk.setActivity(t)}>
            {ACTIVITY_LABEL[t]} · {inr(from)}
          </Chip>
        );
      })}
    </div>
  );
}

export function DayStrip({ bk }: { bk: BookingState }) {
  const [custom, setCustom] = useState(false);
  return (
    <div className="row gap-8" style={{ alignItems: "stretch" }}>
      <div className="daystrip">
        {bk.days.map((d) => (
          <button
            key={d.date}
            className={`day${bk.date === d.date ? " is-on" : ""}`}
            aria-pressed={bk.date === d.date}
            onClick={() => {
              setCustom(false);
              bk.setDate(d.date);
            }}
          >
            <b>{d.label}</b>
            <small className={d.free === 0 ? "is-full" : undefined}>
              {d.date === bk.date
                ? bk.loading
                  ? "checking…"
                  : d.free === 0
                    ? "fully booked"
                    : `${d.free} free`
                : `${d.total} tables`}
            </small>
          </button>
        ))}
        <button
          className={`day day--more${custom ? " is-on" : ""}`}
          onClick={() => setCustom((v) => !v)}
          aria-label="Pick another date"
        >
          <b>＋</b>
          <small>date</small>
        </button>
      </div>
      {custom && (
        <input
          type="date"
          value={bk.date}
          min={bk.days[0]?.date}
          onChange={(e) => bk.setDate(e.target.value)}
          aria-label="Booking date"
          style={{ width: 170, alignSelf: "center" }}
        />
      )}
    </div>
  );
}

/** Duration first, because it decides which start times can exist at all. */
export function DurationChips({ bk }: { bk: BookingState }) {
  const min = Math.min(...bk.pool.map((r) => r.minHours || 1), 1);
  const max = Math.max(...bk.pool.map((r) => r.maxHours || 4), 1);
  const rate = bk.pool.length ? Math.min(...bk.pool.map((r) => r.rate)) : 0;
  const options: number[] = [];
  for (let h = min || 1; h <= (max || 4); h++) options.push(h);

  return (
    <div className="row gap-8 wrapf">
      {options.map((h) => (
        <Chip key={h} active={bk.hours === h} onClick={() => bk.setHours(h)}>
          {h} hr{rate ? ` · ${inr(rate * h)}` : ""}
        </Chip>
      ))}
    </div>
  );
}

const BLOCKED_LABEL: Record<string, string> = {
  past: "past",
  booked: "booked",
  late: "too late",
};

export function SlotGroups({ bk }: { bk: BookingState }) {
  if (bk.loading) {
    return (
      <div className="slots">
        {Array.from({ length: 12 }, (_, i) => (
          <Skeleton key={i} h={52} r={9} />
        ))}
      </div>
    );
  }

  const anyFree = bk.slots.some((s) => !s.blocked);
  if (!anyFree) {
    return (
      <p className="empty" style={{ padding: "28px 16px" }}>
        Nothing free for {bk.hours} hour{bk.hours > 1 ? "s" : ""} on this day. Try a shorter
        booking or another date.
      </p>
    );
  }

  return (
    <div className="stack gap-16">
      {bk.groups.map((g) => (
        <div key={g.id}>
          <div className="slotgroup__head">
            <span>{g.label}</span>
            {g.hint && <span className="slotgroup__hint">{g.hint}</span>}
          </div>
          <div className="slots">
            {g.slots.map((s) => (
              <button
                key={s.h}
                className={`slot${bk.startH === s.h ? " is-on" : ""}${s.blocked ? " is-off" : ""}`}
                disabled={!!s.blocked}
                aria-pressed={bk.startH === s.h}
                onClick={() => bk.setStartH(s.h)}
              >
                <b>{fmtH(s.h)}</b>
                <small>
                  {s.blocked
                    ? BLOCKED_LABEL[s.blocked]
                    : s.free.length === 1
                      ? "1 free"
                      : `${s.free.length} free`}
                </small>
              </button>
            ))}
          </div>
        </div>
      ))}
      {bk.slots.some((s) => s.blocked === "late") && (
        <p className="field__hint">
          “Too late” means a {bk.hours}-hour booking would run past our 2 am close. Shorten it and
          those open up.
        </p>
      )}
    </div>
  );
}

/** Auto-assign by default; this is the escape hatch for a specific table. */
export function TablePicker({ bk }: { bk: BookingState }) {
  const [open, setOpen] = useState(false);
  if (bk.startH === null || bk.freeNow.length < 2) return null;

  return (
    <div style={{ marginTop: 14 }}>
      <button className="link-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {open ? "Hide tables" : `Choose a specific table (${bk.freeNow.length} free)`}
      </button>
      {open && (
        <div className="picks" style={{ marginTop: 12 }}>
          {bk.freeNow.map((r) => (
            <button
              key={r.id}
              className={`pick${bk.resource?.id === r.id ? " is-on" : ""}`}
              aria-pressed={bk.resource?.id === r.id}
              onClick={() => bk.setResource(r)}
            >
              <b>{r.name}</b>
              <small>
                {r.meta} · {inr(r.rate)}/hr
              </small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function GuestPicker({ bk }: { bk: BookingState }) {
  if (!isLounge(bk.resource) && bk.activity !== "lounge") return null;
  const min = Math.min(...bk.pool.map((r) => r.minGuests ?? 2));
  const max = Math.max(...bk.pool.map((r) => r.maxGuests ?? 8));

  return (
    <div style={{ marginTop: 18 }}>
      <label className="field__label">How many of you?</label>
      <div className="stepper">
        <button
          onClick={() => bk.setGuests(Math.max(min, bk.guests - 1))}
          disabled={bk.guests <= min}
          aria-label="Fewer guests"
        >
          −
        </button>
        <span>{bk.guests}</span>
        <button
          onClick={() => bk.setGuests(Math.min(max, bk.guests + 1))}
          disabled={bk.guests >= max}
          aria-label="More guests"
        >
          +
        </button>
      </div>
      <p className="field__hint">
        Seats {min}–{max}. The rate is flat per hour, not per guest.
      </p>
    </div>
  );
}
