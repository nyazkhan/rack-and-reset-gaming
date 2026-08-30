import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { billLinesFromBooking } from "@/lib/bookings";
import { receiptText, whatsAppLink } from "@/lib/receipt";
import { fmtH, inr, toDate } from "@/lib/formatters";
import { digitsOnly, formatMobile } from "@/lib/phone";
import type { Booking, Order } from "@/types";

const METHOD_LABEL: Record<string, string> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
  venue: "At venue",
  online: "Online",
};

/** "9:40 pm", from the settle stamp — falls back to the session's start hour. */
function settledLabel(b: Booking): string {
  const at = toDate(b.settledAt);
  if (!at) return fmtH(b.startH);
  return at.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

/**
 * Tonight's closed tabs. A settled booking leaves the floor grid, but the
 * customer is often still in the room — asking for the bill, or coming back an
 * hour later — so it has to stay findable and the receipt has to stay one tap
 * away.
 */
export function SettledStrip({ settled, orders, takings }: {
  settled: Booking[];
  orders: Order[];
  takings: { total: number; cash: number; upi: number; card: number };
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return settled;
    const digits = digitsOnly(needle);
    return settled.filter((b) =>
      [b.name, b.code, b.table].some((v) => String(v ?? "").toLowerCase().includes(needle)) ||
      (!!digits && digitsOnly(b.phone || "").includes(digits)),
    );
  }, [settled, q]);

  if (!settled.length) return null;

  return (
    <section className={`ct-settled${open ? " is-open" : ""}`}>
      <button className="ct-settled__bar" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="ct-settled__ttl">
          <b>{settled.length}</b> settled tonight
        </span>
        <span className="ct-settled__split">
          {takings.cash > 0 && <em>{inr(takings.cash)} cash</em>}
          {takings.upi > 0 && <em>{inr(takings.upi)} UPI</em>}
          {takings.card > 0 && <em>{inr(takings.card)} card</em>}
        </span>
        <span className="ct-settled__tot">{inr(takings.total)}</span>
        <span className="ct-settled__chev" aria-hidden="true">
          {open ? "▴" : "▾"}
        </span>
      </button>

      {open && (
        <div className="ct-settled__body">
          <input
            className="ct-settled__find"
            placeholder="Find by name, mobile or code"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search settled tabs"
          />

          {rows.length === 0 ? (
            <p className="field__hint" style={{ padding: "6px 2px" }}>
              Nothing matches “{q.trim()}”.
            </p>
          ) : (
            <ul className="ct-settled__list">
              {rows.map((b) => {
                const mine = orders.filter((o) => o.bookingId === b.id);
                const wa = b.phone
                  ? whatsAppLink(b, receiptText(b, billLinesFromBooking(b, mine)))
                  : null;
                return (
                  <li key={b.id} className="ct-srow">
                    <div className="ct-srow__who">
                      <b>{b.name || "Walk-in"}</b>
                      <span>
                        {b.table} · {settledLabel(b)}
                        {b.phone ? ` · ${formatMobile(b.phone)}` : ""}
                      </span>
                    </div>
                    <span className="ct-srow__pay">
                      {METHOD_LABEL[b.payMethod ?? "venue"] ?? "Paid"}
                    </span>
                    <span className="ct-srow__amt">{inr(b.total)}</span>
                    <span className="ct-srow__acts">
                      <Link
                        to={`/print?booking=${encodeURIComponent(b.id)}`}
                        target="_blank"
                        className="ct-mini"
                      >
                        Receipt
                      </Link>
                      {wa && (
                        <a href={wa} target="_blank" rel="noreferrer" className="ct-mini">
                          WhatsApp
                        </a>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
