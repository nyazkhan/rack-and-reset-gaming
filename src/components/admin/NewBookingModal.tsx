import { useState } from "react";
import { Button, Modal, SelectField, TextField, useToast } from "@/components/ui";
import { useBooking } from "@/hooks/useBooking";
import { SlotPicker, DurationPicker, GuestPicker } from "@/components/marketing/BookingControls";
import { bookingCode, saveBooking } from "@/lib/bookings";
import { fmtH, inr, todayStr } from "@/lib/formatters";
import { isLounge } from "@/lib/resources";
import type { PayMethod, RateRule, Resource } from "@/types";

/** Staff-side walk-in booking. Same slot logic as the public form. */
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

  const submit = async () => {
    const r = bk.resource;
    if (!r || bk.startH === null) {
      toast("Pick a table and a start time.", "error");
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
        guests: isLounge(r) ? bk.guests : null,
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
          label="Table or station"
          value={bk.resource?.id ?? ""}
          onChange={(e) => {
            const r = resources.find((x) => x.id === e.target.value);
            if (r) bk.setResource(r);
          }}
        >
          {resources.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} · {inr(r.rate)}/hr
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

      <div style={{ margin: "16px 0" }}>
        <label className="field__label">Start time</label>
        <SlotPicker bk={bk} />
      </div>

      <div className="row gap-20 wrapf">
        <div>
          <label className="field__label">Duration</label>
          <DurationPicker bk={bk} />
        </div>
        <GuestPicker bk={bk} />
        <div className="grow">
          <SelectField
            label="Payment"
            value={payMethod}
            onChange={(e) => setPayMethod(e.target.value as PayMethod)}
          >
            <option value="venue">Pay at venue</option>
            <option value="online">Paid online</option>
          </SelectField>
        </div>
      </div>

      {bk.warning && (
        <p className="field__error" style={{ marginTop: 12 }} role="alert">
          {bk.warning}
        </p>
      )}

      <div className="sumline total" style={{ marginTop: 14 }}>
        <span>
          {bk.startH === null
            ? "Pick a start time"
            : `${fmtH(bk.startH)}–${fmtH(bk.startH + bk.hours)}`}
        </span>
        <span>{inr(bk.charge.amt)}</span>
      </div>

      <Button block style={{ marginTop: 14 }} disabled={busy || !bk.canBook} onClick={() => void submit()}>
        {busy ? "Saving…" : "Create booking"}
      </Button>
    </Modal>
  );
}
