import { Button, Card } from "@/components/ui";
import { GST_RATE } from "@/lib/constants";
import { dateLabel, fmtH, inr } from "@/lib/formatters";
import type { BookingState } from "@/hooks/useBooking";

export interface SummaryProps {
  bk: BookingState;
  foodTotal: number;
  onSubmit: () => void;
}

export function summaryTotals(bk: BookingState, foodTotal: number) {
  const gst = Math.round(foodTotal * GST_RATE);
  return { gst, total: bk.charge.amt + foodTotal + gst };
}

/** Sidebar on desktop; the same numbers appear in SummaryBar on mobile. */
export function BookingSummary({ bk, foodTotal, onSubmit }: SummaryProps) {
  const { gst, total } = summaryTotals(bk, foodTotal);
  const rate = bk.resource?.rate ?? (bk.pool.length ? Math.min(...bk.pool.map((r) => r.rate)) : 0);

  return (
    <Card className="book__summary-card">
      <p className="eyebrow">Your booking</p>

      {bk.startH === null ? (
        <>
          <h2 style={{ fontFamily: "var(--display)", fontSize: 19, margin: "8px 0 4px" }}>
            Pick a time
          </h2>
          <p className="muted" style={{ fontSize: 13.5 }}>
            Choose a start time and we'll hold the first free table for you.
          </p>
        </>
      ) : (
        <>
          <h2 style={{ fontFamily: "var(--display)", fontSize: 19, margin: "8px 0 4px" }}>
            {bk.resource?.name}
          </h2>
          <p className="muted" style={{ fontSize: 13.5 }}>
            {dateLabel(bk.date)}, {fmtH(bk.startH)} – {fmtH(bk.startH + bk.hours)}
            {bk.activity === "lounge" ? ` · ${bk.guests} guests` : ""}
          </p>
          {!bk.manualResource && bk.freeNow.length > 1 && (
            <span className="status status--ok status--plain" style={{ marginTop: 10 }}>
              Assigned automatically
            </span>
          )}
        </>
      )}

      <div style={{ marginTop: 18 }}>
        <div className="sumline">
          <span>
            Table · {bk.hours} × {inr(rate)}
          </span>
          <span>{inr(rate * bk.hours)}</span>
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

      <Button block style={{ marginTop: 18 }} disabled={!bk.canBook} onClick={onSubmit}>
        Continue
      </Button>
      <p className="field__hint" style={{ textAlign: "center" }}>
        Name and number on the next step. Pay at the venue — free cancellation up to two hours
        before.
      </p>
    </Card>
  );
}

/** Sticky bottom bar on phones, so the total never scrolls away. */
export function SummaryBar({ bk, foodTotal, onSubmit }: SummaryProps) {
  const { total } = summaryTotals(bk, foodTotal);

  return (
    <div className="summarybar">
      <div className="grow">
        <b>{inr(total)}</b>
        <div className="summarybar__sub">
          {bk.startH === null
            ? `${bk.hours}h · pick a time`
            : `${bk.hours}h · ${dateLabel(bk.date)} ${fmtH(bk.startH)}`}
        </div>
      </div>
      <Button disabled={!bk.canBook} onClick={onSubmit}>
        Continue
      </Button>
    </div>
  );
}
