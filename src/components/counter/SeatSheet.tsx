import { useMemo, useState } from "react";
import { Button, Modal, useToast } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { maxHoursFrom, nowVenueHour, seatWalkIn } from "@/lib/counter";
import { fmtH, inr } from "@/lib/formatters";
import { digitsOnly, formatMobile, isValidMobile } from "@/lib/phone";
import { isLounge } from "@/lib/resources";
import { tableCharge } from "@/lib/pricing";
import { venueDayStr } from "@/lib/formatters";
import type { FloorTable } from "@/hooks/useFloor";
import type { RateRule } from "@/types";

/** Seats a walk-in. Starts now — there is deliberately no date to choose. */
export function SeatSheet({
  table,
  rateRules,
  onClose,
  onSeated,
}: {
  table: FloorTable | null;
  rateRules: RateRule[];
  onClose: () => void;
  onSeated: () => void;
}) {
  const { user } = useAuth();
  const { toast, error: toastError } = useToast();
  const [hours, setHours] = useState(1);
  const [guests, setGuests] = useState(4);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);

  // Both are required: without a mobile the bill cannot be sent anywhere, and
  // the visit never reaches the customer's history.
  const nameOk = name.trim().length >= 2;
  const phoneOk = isValidMobile(phone);
  const ready = nameOk && phoneOk;

  const startH = nowVenueHour();
  const r = table?.resource;

  // Only offer lengths that actually fit before close and before the next booking.
  const maxHours = useMemo(() => {
    if (!r) return 0;
    const taken = table?.next ? [{ startH: table.next.startH, hours: table.next.hours }] : [];
    return maxHoursFrom(startH, r, taken);
  }, [r, table, startH]);

  const options = Array.from({ length: Math.max(0, maxHours) }, (_, i) => i + 1);
  const chosen = Math.min(hours, maxHours || 1);
  const charge = r ? tableCharge(venueDayStr(), startH, chosen, r, rateRules) : null;

  const seat = async () => {
    if (!r) return;
    setTouched(true);
    if (!ready) return;
    setBusy(true);
    try {
      await seatWalkIn({
        resource: r,
        hours: chosen,
        guests: isLounge(r) ? guests : null,
        name,
        phone,
        rateRules,
        staffUid: user?.uid ?? null,
      });
      toast(`${r.name} started · ${chosen}h`, "ok");
      setName("");
      setPhone("");
      setHours(1);
      onSeated();
      onClose();
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };

  if (!table || !r) return null;

  return (
    <Modal open onClose={onClose} title={r.name}>
      <p className="ct-live ct-live--free">
        <span className="ct-dot" /> Free now · {inr(r.rate)} per hour
      </p>

      {maxHours === 0 ? (
        <p className="empty" style={{ marginTop: 20 }}>
          Nothing fits here before we close
          {table.next ? ` — booked from ${fmtH(table.next.startH)}` : ""}.
        </p>
      ) : (
        <>
          <div className="ct-field">
            <label className="field__label">How long?</label>
            <div className="ct-bigrow">
              {options.map((h) => (
                <button
                  key={h}
                  className={`chip${chosen === h ? " is-on" : ""}`}
                  onClick={() => setHours(h)}
                >
                  {h} hr
                </button>
              ))}
            </div>
          </div>

          {isLounge(r) && (
            <div className="ct-field">
              <label className="field__label">Guests</label>
              <div className="ct-bigrow">
                {[2, 3, 4, 5, 6, 8].map((g) => (
                  <button
                    key={g}
                    className={`chip${guests === g ? " is-on" : ""}`}
                    onClick={() => setGuests(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="form-grid cols-2">
            <div className="field">
              <label className="field__label" htmlFor="ct-name">
                Name
              </label>
              <input
                id="ct-name"
                placeholder="Who's playing?"
                required
                aria-invalid={touched && !nameOk}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="ct-phone">
                Mobile
              </label>
              <input
                id="ct-phone"
                type="tel"
                inputMode="numeric"
                placeholder="98765 43210"
                required
                aria-invalid={touched && !phoneOk}
                value={formatMobile(phone)}
                onChange={(e) => setPhone(digitsOnly(e.target.value).slice(0, 10))}
              />
            </div>
          </div>
          <p className={`field__hint${touched && !ready ? " field__hint--bad" : ""}`}>
            {touched && !nameOk
              ? "Add the guest's name."
              : touched && !phoneOk
                ? "Add a 10-digit mobile — the bill is sent there."
                : "The bill goes to this number, and the visit joins their history."}
          </p>

          <div className="ct-bill">
            <div className="ct-bline">
              <span>
                {chosen} hr × {inr(r.rate)}
              </span>
              <b>{inr(r.rate * chosen)}</b>
            </div>
            {charge && charge.disc > 0 && (
              <div className="ct-bline">
                <span>{charge.labels[0] || "Happy hours"}</span>
                <b style={{ color: "var(--success-dark)" }}>−{inr(charge.disc)}</b>
              </div>
            )}
            <div className="ct-bline">
              <span>Starts</span>
              <b>Now · {fmtH(startH)}</b>
            </div>
            <div className="ct-btotal">
              <span>Table</span>
              <span>{inr(charge?.amt ?? 0)}</span>
            </div>
          </div>

          <Button
            block
            size="lg"
            style={{ marginTop: 18 }}
            disabled={busy}
            onClick={() => void seat()}
          >
            {busy ? "Starting…" : "Start the clock"}
          </Button>
        </>
      )}
    </Modal>
  );
}
