import { useEffect, useState } from "react";
import { Button, Modal, SelectField, TextField } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { dateLabel, fmtH, inr, phoneOk } from "@/lib/formatters";
import { isLounge } from "@/lib/resources";
import type { BookingState } from "@/hooks/useBooking";
import type { PayMethod } from "@/types";

export interface ConfirmPayload {
  name: string;
  phone: string;
  payMethod: PayMethod;
}

export function ConfirmBookingModal({
  open,
  onClose,
  bk,
  total,
  error,
  busy,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  bk: BookingState;
  total: number;
  error: string;
  busy: boolean;
  onConfirm: (p: ConfirmPayload) => void;
}) {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [payMethod, setPayMethod] = useState<PayMethod>("venue");
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (open) setName(user?.displayName || "");
  }, [open, user]);

  const submit = () => {
    const trimmed = phone.replace(/\s+/g, "");
    if (!name.trim() || !phoneOk(trimmed)) {
      setLocalError("Add your name and a valid 10-digit mobile number.");
      return;
    }
    setLocalError("");
    onConfirm({ name: name.trim(), phone: trimmed, payMethod });
  };

  const when =
    bk.startH === null
      ? ""
      : `${dateLabel(bk.date)}, ${fmtH(bk.startH)}–${fmtH(bk.startH + bk.hours)}`;

  return (
    <Modal open={open} onClose={onClose} title="Confirm your booking">
      <p className="sub" style={{ fontSize: 13.5, marginBottom: 16 }}>
        {bk.resource?.name}
        {isLounge(bk.resource) ? ` · ${bk.guests} guests` : ""} — {when} · Total {inr(total)}
      </p>

      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <TextField label="Name" value={name} autoComplete="name" onChange={(e) => setName(e.target.value)} />
        <TextField
          label="Mobile"
          type="tel"
          inputMode="numeric"
          placeholder="10-digit number"
          value={phone}
          autoComplete="tel"
          onChange={(e) => setPhone(e.target.value)}
          error={localError || error}
          hint="We send booking updates on WhatsApp."
        />
        <SelectField
          label="Payment"
          value={payMethod}
          onChange={(e) => setPayMethod(e.target.value as PayMethod)}
        >
          <option value="venue">Pay at the venue</option>
          <option value="online">Already paid online</option>
        </SelectField>
        <Button type="submit" block disabled={busy}>
          {busy ? "Booking…" : `Confirm · ${inr(total)}`}
        </Button>
      </form>
    </Modal>
  );
}
