import { Button, Card, EmptyState, Skeleton } from "@/components/ui";
import { CLOSE_H } from "@/lib/constants";
import { dateLabel, fmtH, inr, shiftDate, todayStr } from "@/lib/formatters";
import { isLounge } from "@/lib/resources";
import type { BookingState } from "@/hooks/useBooking";
import type { Resource } from "@/types";

export function ResourcePicker({ bk, resources }: { bk: BookingState; resources: Resource[] }) {
  return (
    <div className="picks">
      {resources.map((r) => (
        <button
          key={r.id}
          className={`pick${bk.resource?.id === r.id ? " is-on" : ""}`}
          onClick={() => bk.setResource(r)}
          aria-pressed={bk.resource?.id === r.id}
        >
          {r.name}
          <small>{inr(r.rate)}/hr</small>
        </button>
      ))}
    </div>
  );
}

export function DatePicker({ bk }: { bk: BookingState }) {
  const today = todayStr();
  return (
    <div className="row gap-8 wrapf">
      <input
        type="date"
        value={bk.date}
        min={today}
        max={shiftDate(today, 30)}
        onChange={(e) => bk.setDate(e.target.value)}
        aria-label="Booking date"
        style={{ width: "auto", flex: "1 1 170px" }}
      />
      <Button
        size="sm"
        variant={bk.date === today ? "primary" : "ghost"}
        onClick={() => bk.setDate(today)}
      >
        Today
      </Button>
      <Button
        size="sm"
        variant={bk.date === shiftDate(today, 1) ? "primary" : "ghost"}
        onClick={() => bk.setDate(shiftDate(today, 1))}
      >
        Tomorrow
      </Button>
    </div>
  );
}

export function SlotPicker({ bk }: { bk: BookingState }) {
  if (bk.loadingSlots) {
    return (
      <div className="slots">
        {Array.from({ length: 16 }, (_, i) => (
          <Skeleton key={i} h={35} r={10} />
        ))}
      </div>
    );
  }
  if (!bk.slots.some((s) => !s.disabled)) {
    return <EmptyState message="No free start times left on this date. Try another day." />;
  }
  return (
    <div className="slots" role="group" aria-label="Start time">
      {bk.slots.map((s) => (
        <button
          key={s.h}
          className={`slot${bk.startH === s.h ? " is-on" : ""}`}
          disabled={s.disabled}
          aria-pressed={bk.startH === s.h}
          onClick={() => bk.setStartH(s.h)}
        >
          {fmtH(s.h)}
        </button>
      ))}
    </div>
  );
}

export function DurationPicker({ bk }: { bk: BookingState }) {
  const min = bk.resource?.minHours || 1;
  const max = bk.resource?.maxHours || 4;
  return (
    <div className="stepper">
      <button onClick={() => bk.setHours(bk.hours - 1)} disabled={bk.hours <= min} aria-label="Shorter">
        −
      </button>
      <span>{bk.hours} hr</span>
      <button onClick={() => bk.setHours(bk.hours + 1)} disabled={bk.hours >= max} aria-label="Longer">
        +
      </button>
    </div>
  );
}

export function GuestPicker({ bk }: { bk: BookingState }) {
  if (!isLounge(bk.resource)) return null;
  const min = bk.resource?.minGuests ?? 2;
  const max = bk.resource?.maxGuests ?? 8;
  return (
    <div>
      <label className="field__label">Guests</label>
      <div className="stepper">
        <button onClick={() => bk.setGuests(Math.max(min, bk.guests - 1))} disabled={bk.guests <= min} aria-label="Fewer guests">
          −
        </button>
        <span>{bk.guests}</span>
        <button onClick={() => bk.setGuests(Math.min(max, bk.guests + 1))} disabled={bk.guests >= max} aria-label="More guests">
          +
        </button>
      </div>
      <p className="field__hint">
        Lounge seats {min}–{max}. The rate is flat per hour, not per guest.
      </p>
    </div>
  );
}

export function BookingSummary({
  bk,
  foodTotal,
  gst,
  onSubmit,
  submitLabel = "Confirm booking",
}: {
  bk: BookingState;
  foodTotal: number;
  gst: number;
  onSubmit: () => void;
  submitLabel?: string;
}) {
  const r = bk.resource;
  const total = bk.charge.amt + foodTotal + gst;

  return (
    <Card>
      <p className="eyebrow">Your table</p>
      <h3 style={{ fontFamily: "var(--display)", fontSize: 20, margin: "8px 0 4px", fontWeight: 500 }}>
        {r?.name ?? "Pick a table"}
      </h3>
      <p className="muted" style={{ fontSize: 13 }}>
        {bk.startH === null
          ? "Pick a start time"
          : `${dateLabel(bk.date)}, ${fmtH(bk.startH)}–${fmtH(bk.startH + bk.hours)}`}
        {isLounge(r) ? ` · ${bk.guests} guests` : ""}
      </p>

      <div style={{ marginTop: 14 }}>
        <div className="sumline">
          <span>
            Table · {bk.hours} × {inr(r?.rate ?? 0)}
          </span>
          <span>{inr((r?.rate ?? 0) * bk.hours)}</span>
        </div>
        {bk.charge.disc > 0 && (
          <div className="sumline disc">
            <span>{bk.charge.labels[0] || "Happy hours"} · discount</span>
            <span>−{inr(bk.charge.disc)}</span>
          </div>
        )}
        {foodTotal > 0 && (
          <>
            <div className="sumline">
              <span>Food pre-order</span>
              <span>{inr(foodTotal)}</span>
            </div>
            <div className="sumline">
              <span>GST 5% (food)</span>
              <span>{inr(gst)}</span>
            </div>
          </>
        )}
        <div className="sumline total">
          <span>Total</span>
          <span>{inr(total)}</span>
        </div>
      </div>

      {bk.warning && (
        <p className="field__error" style={{ marginTop: 12 }} role="alert">
          {bk.warning}
        </p>
      )}

      <Button block style={{ marginTop: 16 }} disabled={!bk.canBook} onClick={onSubmit}>
        {submitLabel}
      </Button>
      <p className="field__hint" style={{ textAlign: "center" }}>
        Pay at the venue. Free cancellation up to 2 hours before. We close at {fmtH(CLOSE_H)}.
      </p>
    </Card>
  );
}
