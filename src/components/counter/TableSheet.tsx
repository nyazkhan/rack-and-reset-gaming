import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, Modal, useToast } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { extendBooking, settleBooking } from "@/lib/counter";
import { billLinesFromBooking } from "@/lib/bookings";
import { receiptText, whatsAppLink } from "@/lib/receipt";
import { fmtH, inr } from "@/lib/formatters";
import { formatMobile } from "@/lib/phone";
import { SETTLE_METHODS } from "@/types";
import type { FloorTable } from "@/hooks/useFloor";
import type { Order, PayMethod, RateRule } from "@/types";

const METHOD_LABEL: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card" };

/** A table in play: running bill and the three things a manager does next. */
export function TableSheet({
  table,
  orders,
  rateRules,
  onClose,
  onAddFood,
  onChanged,
}: {
  table: FloorTable;
  orders: Order[];
  rateRules: RateRule[];
  onClose: () => void;
  onAddFood: () => void;
  onChanged: () => void;
}) {
  const { user } = useAuth();
  const { toast, error: toastError } = useToast();
  const [settling, setSettling] = useState(false);
  const [method, setMethod] = useState<PayMethod>("cash");
  const [busy, setBusy] = useState(false);

  const b = table.booking;
  const bill = table.bill;
  if (!b || !bill) return null;

  const mine = orders.filter((o) => o.bookingId === b.id && o.status !== "cancelled");
  const lines = mine.flatMap((o) => o.items ?? []);
  const late = table.minutesLeft <= 0;

  const extend = async () => {
    setBusy(true);
    try {
      const hours = await extendBooking(b, table.resource, rateRules, 1);
      toast(`Extended to ${hours} hours`, "ok");
      onChanged();
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };

  const settle = async () => {
    setBusy(true);
    try {
      await settleBooking(b, method, bill, user?.uid ?? null);
      toast(`${b.table} settled · ${inr(bill.total)} by ${METHOD_LABEL[method]}`, "ok");
      onChanged();
      onClose();
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={b.table}>
      <p className={`ct-live${late ? " ct-live--over" : ""}`}>
        <span className="ct-dot" />
        {late
          ? `Over by ${Math.abs(table.minutesLeft)} min · started ${fmtH(b.startH)}`
          : `Ends in ${table.minutesLeft} min · started ${fmtH(b.startH)}`}
      </p>

      <div className="spread" style={{ marginTop: 16 }}>
        <div>
          <b style={{ fontSize: 16 }}>{b.name || "Walk-in"}</b>
          <div className="field__hint" style={{ margin: "2px 0 0" }}>
            {b.hours} hour{b.hours === 1 ? "" : "s"}
            {b.guests ? ` · ${b.guests} guests` : ""}
            {b.code ? ` · ${b.code}` : ""}
          </div>
        </div>
        <span className="status status--neutral status--plain">
          {b.phone ? formatMobile(b.phone) : "No mobile"}
        </span>
      </div>

      <div className="ct-bill">
        <div className="ct-bline">
          <span>
            Table · {b.hours} hr × {inr(b.rate)}
          </span>
          <b>{inr(bill.tableAmt + bill.discount)}</b>
        </div>
        {bill.discount > 0 && (
          <div className="ct-bline">
            <span>Discount</span>
            <b style={{ color: "var(--success-dark)" }}>−{inr(bill.discount)}</b>
          </div>
        )}
        {lines.map((it, i) => (
          <div className="ct-bline" key={`${it.name}-${i}`}>
            <span>
              {it.qty}× {it.name}
              {it.variant ? ` · ${it.variant}` : ""}
            </span>
            <b>{inr(it.qty * it.price)}</b>
          </div>
        ))}
        {bill.gst > 0 && (
          <div className="ct-bline">
            <span>GST 5% on food</span>
            <b>{inr(bill.gst)}</b>
          </div>
        )}
        <div className="ct-btotal">
          <span>{settling ? "Total" : "Running total"}</span>
          <span>{inr(bill.total)}</span>
        </div>
      </div>

      {mine.some((o) => o.status !== "served") && (
        <p className="field__hint">
          {mine.filter((o) => o.status !== "served").length} order
          {mine.filter((o) => o.status !== "served").length === 1 ? "" : "s"} still with the kitchen.
        </p>
      )}

      {!settling ? (
        <div className="ct-acts">
          <button className="ct-act" onClick={onAddFood}>
            <i>＋</i>Add food
          </button>
          <button className="ct-act" disabled={busy} onClick={() => void extend()}>
            <i>⏱</i>
            {busy ? "…" : "+1 hour"}
          </button>
          <button className="ct-act ct-act--wide" onClick={() => setSettling(true)}>
            Settle &amp; free the table
          </button>
        </div>
      ) : (
        <>
          <div className="ct-field" style={{ marginTop: 20 }}>
            <label className="field__label">Paid by</label>
            <div className="ct-bigrow">
              {SETTLE_METHODS.map((m) => (
                <button
                  key={m}
                  className={`chip${method === m ? " is-on" : ""}`}
                  onClick={() => setMethod(m)}
                >
                  {METHOD_LABEL[m]}
                </button>
              ))}
            </div>
          </div>

          <div className="row gap-8" style={{ marginTop: 14 }}>
            <Link to={`/print?booking=${encodeURIComponent(b.id)}`} target="_blank">
              <Button size="sm" variant="ghost">
                Print receipt
              </Button>
            </Link>
            {b.phone && (
              <a
                href={whatsAppLink(b, receiptText(b, billLinesFromBooking(b, mine)))}
                target="_blank"
                rel="noreferrer"
              >
                <Button size="sm" variant="ghost">
                  Send on WhatsApp
                </Button>
              </a>
            )}
            <Button size="sm" variant="quiet" onClick={() => setSettling(false)}>
              Back
            </Button>
          </div>

          <Button
            block
            size="lg"
            variant="dark"
            style={{ marginTop: 16 }}
            disabled={busy}
            onClick={() => void settle()}
          >
            {busy ? "Settling…" : `Mark paid · ${inr(bill.total)}`}
          </Button>
        </>
      )}
    </Modal>
  );
}
