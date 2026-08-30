import { useState } from "react";
import { Button, Modal, SelectField, TextField, useToast } from "@/components/ui";
import { useBooking } from "@/hooks/useBooking";
import {
  ACTIVITY_LABEL,
  DurationChips,
  GuestPicker,
  SlotGroups,
} from "@/components/booking/BookingPieces";
import { bookingCode, saveBooking } from "@/lib/bookings";
import { fmtH, inr, todayStr } from "@/lib/formatters";
import type { ActivityId } from "@/hooks/useBooking";
import type { PayMethod, RateRule, Resource } from "@/types";

const ORDER: ActivityId[] = ["snooker", "pool", "console", "lounge"];

/**
 * Staff-side walk-in booking. Same availability engine as the public widget,
 * but the table is always chosen explicitly — staff are usually booking a
 * specific table the customer is standing next to.
 */
export function NewBookingModal({
  open,
  onClose,
  resources,
  rateRules,
}: {
  open: boolean;
  onClose: () => void;
  resources: Resource[];
  rateRules: RateRule[];
}) {
  const { toast, error: toastError } = useToast();
  const bk = useBooking(resources, rateRules);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [payMethod, setPayMethod] = useState<PayMethod>("venue");
  const [busy, setBusy] = useState(false);

  const types = ORDER.filter((t) => resources.some((r) => r.type === t));

  const submit = async () => {
    const r = bk.resource;
    if (!r || bk.startH === null) {
      toast("Pick a start time first.", "error");
      return;
    }
    if (!name.trim()) {
      toast("Add the guest's name.", "error");
      return;
    }
    setBusy(true);
    try {
      const saved = await saveBooking({
        uid: null,
        name: name.trim(),
        phone: phone.trim(),
        table: r.name,
        resourceId: r.id,
        date: bk.date,
        startH: bk.startH,
        hours: bk.hours,
        guests: bk.activity === "lounge" ? bk.guests : null,
        rate: r.rate,
        tableAmt: bk.charge.amt,
        discount: bk.charge.disc,
        discountLabels: bk.charge.labels,
        foodAmt: 0,
        gst: 0,
        total: bk.charge.amt,
        payMethod,
        status: "confirmed",
        code: bookingCode(),
        source: "admin",
      });
      toast(`Booked — ${saved.code}`, "ok");
      setName("");
      setPhone("");
      await bk.refresh();
      onClose();
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New booking" wide>
      <div className="form-grid cols-2">
        <SelectField
          label="Activity"
          value={bk.activity}
          onChange={(e) => bk.setActivity(e.target.value as ActivityId)}
        >
          {types.map((t) => (
            <option key={t} value={t}>
              {ACTIVITY_LABEL[t]}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Date"
          type="date"
          value={bk.date}
          min={todayStr()}
          onChange={(e) => bk.setDate(e.target.value)}
        />
        <TextField label="Guest name" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField
          label="Mobile"
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>

      <div style={{ marginTop: 18 }}>
        <label className="field__label">Duration</label>
        <DurationChips bk={bk} />
        <GuestPicker bk={bk} />
      </div>

      <div style={{ marginTop: 18 }}>
        <label className="field__label">Start time</label>
        <SlotGroups bk={bk} />
      </div>

      {bk.startH !== null && (
        <div style={{ marginTop: 18 }}>
          <label className="field__label">Table</label>
          <div className="picks">
            {bk.freeNow.map((r) => (
              <button
                key={r.id}
                className={`pick${bk.resource?.id === r.id ? " is-on" : ""}`}
                aria-pressed={bk.resource?.id === r.id}
                onClick={() => bk.setResource(r)}
              >
                <b>{r.name}</b>
                <small>{inr(r.rate)}/hr</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: 18 }}>
        <SelectField
          label="Payment"
          value={payMethod}
          onChange={(e) => setPayMethod(e.target.value as PayMethod)}
        >
          <option value="venue">Pay at venue</option>
          <option value="online">Paid online</option>
        </SelectField>
      </div>

      <div className="sumline total" style={{ marginTop: 16 }}>
        <span>
          {bk.startH === null
            ? "Pick a start time"
            : `${bk.resource?.name} · ${fmtH(bk.startH)}–${fmtH(bk.startH + bk.hours)}`}
        </span>
        <span>{inr(bk.charge.amt)}</span>
      </div>

      <Button block style={{ marginTop: 14 }} disabled={busy || !bk.canBook} onClick={() => void submit()}>
        {busy ? "Saving…" : "Create booking"}
      </Button>
    </Modal>
  );
}
