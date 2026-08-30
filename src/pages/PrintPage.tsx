import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { Button, Chip } from "@/components/ui";
import { LogoPlaque } from "@/components/layout/Logo";
import { db, isDemo } from "@/services/firebase";
import { demoBookings, demoOrders } from "@/lib/demoData";
import { billLinesFromBooking, updateBookingContact } from "@/lib/bookings";
import { payLabel, receiptFile, receiptText, whatsAppLink } from "@/lib/receipt";
import type { Bill } from "@/lib/bookings";
import { foodTotal, gstSummary, isActive, metrics, tableTotal } from "@/lib/analytics";
import { VENUE } from "@/lib/constants";
import { dateLabel, fmtH, inr, todayStr } from "@/lib/formatters";
import { digitsOnly, formatMobile, isValidMobile } from "@/lib/phone";
import type { Booking, Order } from "@/types";

type Report = "receipt" | "day" | "gst";

const REPORTS: { id: Report; label: string }[] = [
  { id: "receipt", label: "Receipt" },
  { id: "day", label: "Day closing" },
  { id: "gst", label: "GST summary" },
];

function Header({ title, sub }: { title: string; sub: string }) {
  return (
    <>
      <LogoPlaque width={188} mono className="doc__plaque" />
      <p className="meta">{VENUE.address}</p>
      <p className="meta">{VENUE.phone}</p>
      <div className="rule" />
      <p style={{ fontWeight: 700 }}>{title}</p>
      <p className="meta">{sub}</p>
    </>
  );
}

function Receipt({ booking, bill }: { booking: Booking; bill: Bill }) {
  return (
    <div className="doc doc--receipt">
      <Header
        title={`Bill · ${booking.code || booking.id.slice(0, 6)}`}
        sub={`${dateLabel(booking.date)} · ${fmtH(booking.startH)}–${fmtH(booking.startH + booking.hours)}`}
      />
      <p style={{ marginTop: 10 }}>
        {booking.name || "Guest"} · {booking.phone || "—"}
      </p>
      <p className="meta">
        {booking.table}
        {booking.guests ? ` · ${booking.guests} guests` : ""}
      </p>
      <div className="rule" />
      {bill.lines.map((l, i) => (
        <div className="tot" key={`${l.label}-${i}`}>
          <span>
            {l.qty > 1 ? `${l.qty}× ` : ""}
            {l.label}
          </span>
          <span>{inr(l.amount)}</span>
        </div>
      ))}
      <div className="tot grand">
        <span>Total</span>
        <span>{inr(bill.total)}</span>
      </div>
      <p className="meta" style={{ marginTop: 8 }}>{payLabel(booking)}</p>
      <p className="foot">Thanks for playing. See you again.</p>
    </div>
  );
}

function DayClosing({ rows, from, to }: { rows: Booking[]; from: string; to: string }) {
  const m = metrics(rows);
  const live = [...m.live].sort((a, b) =>
    a.date === b.date ? a.startH - b.startH : a.date < b.date ? -1 : 1,
  );

  return (
    <div className="doc">
      <Header title="Day closing report" sub={from === to ? from : `${from} → ${to}`} />

      <h2>Summary</h2>
      <div className="tot">
        <span>Bookings (live)</span>
        <span>{m.live.length}</span>
      </div>
      <div className="tot">
        <span>Cancelled / no-show</span>
        <span>
          {m.cancelled.length} / {m.noshow.length}
        </span>
      </div>
      <div className="tot">
        <span>Hours sold</span>
        <span>{m.hrs}</span>
      </div>
      <div className="tot">
        <span>Table revenue</span>
        <span>{inr(m.table)}</span>
      </div>
      <div className="tot">
        <span>Food revenue</span>
        <span>{inr(m.food)}</span>
      </div>
      <div className="tot">
        <span>GST collected</span>
        <span>{inr(m.gst)}</span>
      </div>
      <div className="tot grand">
        <span>Gross</span>
        <span>{inr(m.rev)}</span>
      </div>

      <h2>Bookings</h2>
      <table>
        <thead>
          <tr>
            <th>Time</th>
            <th>Table</th>
            <th>Guest</th>
            <th>Pay</th>
            <th className="n">Table ₹</th>
            <th className="n">Food ₹</th>
            <th className="n">Total</th>
          </tr>
        </thead>
        <tbody>
          {live.map((b) => (
            <tr key={b.id}>
              <td>
                {b.date.slice(5)} {fmtH(b.startH)}
              </td>
              <td>{b.table}</td>
              <td>{b.name || "—"}</td>
              <td>{b.payMethod === "online" ? "online" : "venue"}</td>
              <td className="n">{inr(tableTotal(b))}</td>
              <td className="n">{inr(foodTotal(b))}</td>
              <td className="n">{inr(b.total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4}>Total</td>
            <td className="n">{inr(m.table)}</td>
            <td className="n">{inr(m.food)}</td>
            <td className="n">{inr(m.rev)}</td>
          </tr>
        </tfoot>
      </table>

      <p className="foot">
        Generated {new Date().toLocaleString("en-IN")} · {VENUE.name}
      </p>
    </div>
  );
}

function GstReport({ rows, from, to }: { rows: Booking[]; from: string; to: string }) {
  const g = gstSummary(rows);
  const live = rows.filter(isActive).filter((b) => foodTotal(b) > 0);

  return (
    <div className="doc">
      <Header title="GST summary" sub={`${from} → ${to}`} />
      <p className="meta" style={{ marginTop: 10 }}>
        GST is charged at 5% on food only. Table time is not taxed in this report.
      </p>

      <h2>Totals</h2>
      <div className="tot">
        <span>Food net of tax</span>
        <span>{inr(g.foodNet)}</span>
      </div>
      <div className="tot">
        <span>CGST 2.5%</span>
        <span>{inr(g.cgst)}</span>
      </div>
      <div className="tot">
        <span>SGST 2.5%</span>
        <span>{inr(g.sgst)}</span>
      </div>
      <div className="tot">
        <span>Total GST</span>
        <span>{inr(g.gst)}</span>
      </div>
      <div className="tot">
        <span>Table charges (no GST)</span>
        <span>{inr(g.tableNet)}</span>
      </div>
      <div className="tot grand">
        <span>Gross collected</span>
        <span>{inr(g.gross)}</span>
      </div>

      <h2>Taxable bookings</h2>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Code</th>
            <th>Guest</th>
            <th className="n">Food net</th>
            <th className="n">GST</th>
          </tr>
        </thead>
        <tbody>
          {live.map((b) => (
            <tr key={b.id}>
              <td>{b.date}</td>
              <td>{b.code || "—"}</td>
              <td>{b.name || "—"}</td>
              <td className="n">{inr(foodTotal(b))}</td>
              <td className="n">{inr(b.gst ?? 0)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Total</td>
            <td className="n">{inr(g.foodNet)}</td>
            <td className="n">{inr(g.gst)}</td>
          </tr>
        </tfoot>
      </table>

      <p className="foot">
        Generated {new Date().toLocaleString("en-IN")} · {VENUE.name}
      </p>
    </div>
  );
}

/**
 * Sends the bill to the customer.
 *
 * The counter often settles a walk-in before anyone asks for a receipt, so the
 * booking frequently has no mobile on it. Rather than opening WhatsApp on the
 * contact chooser, the details are editable here and saved back to the booking,
 * which also puts them on the printed bill and the shared image.
 *
 * WhatsApp is a real link, not a scripted `window.open` — a popup blocker will
 * swallow the latter. It carries the itemised bill as text, which is the only
 * thing a wa.me link can carry; the picture of the bill is a separate action,
 * because attaching a file is only possible through the native share sheet.
 */
function ShareReceipt({
  booking,
  bill,
  onSaved,
}: {
  booking: Booking;
  bill: Bill;
  onSaved: (patch: { name?: string; phone?: string }) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState(booking.name === "Walk-in" ? "" : booking.name || "");
  const [phone, setPhone] = useState(digitsOnly(booking.phone || ""));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState("");

  // Built ahead of the click: Safari drops the user-gesture permission across
  // an await, so the image has to be ready before the button is pressed.
  useEffect(() => {
    let alive = true;
    void receiptFile({ ...booking, name: name.trim() || booking.name, phone }, bill).then((f) => {
      if (alive) setFile(f);
    });
    return () => {
      alive = false;
    };
  }, [booking, bill, name, phone]);

  // The message reflects what is typed, not only what has been saved — the
  // manager should not have to press Save to get the name into the bill.
  const edited: Booking = {
    ...booking,
    name: name.trim() || booking.name,
    phone: isValidMobile(phone) ? phone : booking.phone,
  };

  const nav = navigator as Navigator & {
    canShare?: (d: unknown) => boolean;
    share?: (d: unknown) => Promise<void>;
  };
  const canShareFile = !!file && !!nav.share && !!nav.canShare?.({ files: [file] });
  const ready = isValidMobile(phone);

  const save = useCallback(async () => {
    const patch: { name?: string; phone?: string } = {};
    const n = name.trim();
    if (n && n !== booking.name) patch.name = n;
    if (isValidMobile(phone) && phone !== booking.phone) patch.phone = phone;
    if (!Object.keys(patch).length) return;
    setSaving(true);
    setSaved("");
    try {
      await updateBookingContact(booking.id, patch);
      onSaved(patch);
      setSaved("Saved to this bill.");
    } catch (e) {
      setSaved(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }, [booking.id, booking.name, booking.phone, name, phone, onSaved]);

  const sendImage = useCallback(async () => {
    if (!file) return;
    setBusy(true);
    try {
      if (canShareFile && nav.share) {
        await nav.share({ files: [file], text: receiptText(edited, bill) });
        return;
      }
      // No share sheet: hand over the PNG so it can be attached by hand.
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) {
        console.warn("Could not share the bill image", e);
      }
    } finally {
      setBusy(false);
    }
  }, [file, canShareFile, nav, booking, bill]);

  return (
    <div className="share">
      <input
        className="share__in"
        placeholder="Customer name"
        aria-label="Customer name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        className="share__in"
        type="tel"
        inputMode="numeric"
        placeholder="Mobile — 10 digits"
        aria-label="Customer mobile"
        value={formatMobile(phone)}
        onChange={(e) => setPhone(digitsOnly(e.target.value).slice(0, 10))}
      />
      <Button size="sm" variant="quiet" disabled={saving} onClick={() => void save()}>
        {saving ? "Saving…" : "Save"}
      </Button>

      <a
        href={whatsAppLink(edited, receiptText(edited, bill), phone)}
        target="_blank"
        rel="noreferrer"
        title={ready ? undefined : "Add a 10-digit mobile to send straight to the customer"}
      >
        <Button size="sm">{ready ? "Send on WhatsApp" : "Open WhatsApp"}</Button>
      </a>
      <Button size="sm" variant="ghost" disabled={!file || busy} onClick={() => void sendImage()}>
        {canShareFile ? "Share bill image" : "Save bill image"}
      </Button>
      {saved && <span className="share__note">{saved}</span>}
    </div>
  );
}

export function PrintPage() {
  const [params, setParams] = useSearchParams();
  const bookingId = params.get("booking");
  const report = (params.get("report") as Report) || (bookingId ? "receipt" : "day");
  const from = params.get("from") || todayStr();
  const to = params.get("to") || from;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [rows, setRows] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    void (async () => {
      setLoading(true);
      setError("");
      if (isDemo()) {
        const rows = demoBookings();
        const target = rows.find((b) => b.id === bookingId) ?? rows[0] ?? null;
        setRows(rows);
        setOrders(demoOrders().filter((o) => o.bookingId === target?.id));
        setBooking(target);
        setLoading(false);
        return;
      }
      try {
        if (report === "receipt" && bookingId) {
          const snap = await getDoc(doc(db(), "bookings", bookingId));
          if (!alive) return;
          if (!snap.exists()) {
            setError("Booking not found.");
          } else {
            setBooking({ id: snap.id, ...snap.data() } as Booking);
            const os = await getDocs(
              query(collection(db(), "orders"), where("bookingId", "==", bookingId)),
            );
            if (alive) setOrders(os.docs.map((d) => ({ id: d.id, ...d.data() }) as Order));
          }
        } else {
          const snap = await getDocs(
            query(collection(db(), "bookings"), where("date", ">=", from), where("date", "<=", to)),
          );
          if (alive) setRows(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking));
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "Could not load the report.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [report, bookingId, from, to]);

  const setField = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(params);
      for (const [k, v] of Object.entries(patch)) next.set(k, v);
      setParams(next, { replace: true });
    },
    [params, setParams],
  );

  const bill = useMemo(
    () => (booking ? billLinesFromBooking(booking, orders) : null),
    [booking, orders],
  );

  const body = useMemo(() => {
    if (loading) return <p className="doc">Loading…</p>;
    if (error) return <p className="doc">{error}</p>;
    if (report === "receipt") {
      return booking ? (
        <Receipt booking={booking} bill={bill!} />
      ) : (
        <p className="doc">
          Open a receipt from Admin → Bookings, or add <code>?booking=&lt;id&gt;</code> to the URL.
        </p>
      );
    }
    if (report === "gst") return <GstReport rows={rows} from={from} to={to} />;
    return <DayClosing rows={rows} from={from} to={to} />;
  }, [loading, error, report, booking, bill, rows, from, to]);

  return (
    <div className="print-shell">
      <div className="print-bar no-print">
        <div className="row gap-8 wrapf">
          {REPORTS.map((r) => (
            <Chip
              key={r.id}
              size="sm"
              active={report === r.id}
              onClick={() => setField({ report: r.id })}
            >
              {r.label}
            </Chip>
          ))}
        </div>

        {report !== "receipt" && (
          <div className="row gap-8 wrapf">
            <input
              type="date"
              value={from}
              onChange={(e) => setField({ from: e.target.value })}
              aria-label="From date"
              style={{ width: "auto", background: "#fff", color: "#111", borderColor: "#ddd" }}
            />
            <input
              type="date"
              value={to}
              onChange={(e) => setField({ to: e.target.value })}
              aria-label="To date"
              style={{ width: "auto", background: "#fff", color: "#111", borderColor: "#ddd" }}
            />
          </div>
        )}

        <div className="row gap-8">
          {report === "receipt" && booking && bill && (
            <ShareReceipt
              booking={booking}
              bill={bill}
              onSaved={(patch) => setBooking((b) => (b ? { ...b, ...patch } : b))}
            />
          )}
          <Button size="sm" onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </div>

      <div className="wrap">{body}</div>
    </div>
  );
}

export default PrintPage;
