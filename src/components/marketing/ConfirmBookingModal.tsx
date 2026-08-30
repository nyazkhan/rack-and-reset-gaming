import { useEffect, useState } from "react";
import { Button, Modal, TextField } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { dateLabel, fmtH, inr } from "@/lib/formatters";
import { digitsOnly, formatMobile, isValidMobile } from "@/lib/phone";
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
  const { user, phone: verifiedPhone } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const payMethod: PayMethod = "venue";
  const [localError, setLocalError] = useState("");

  // Everything we already know is prefilled; a verified number is not editable.
  useEffect(() => {
    if (!open) return;
    setName(user?.displayName || "");
    if (verifiedPhone) setPhone(digitsOnly(verifiedPhone));
  }, [open, user, verifiedPhone]);

  const submit = () => {
    if (!name.trim()) {
      setLocalError("Add your name so staff know who booked.");
      return;
    }
    if (!isValidMobile(phone)) {
      setLocalError("Enter a valid 10-digit mobile number.");
      return;
    }
    setLocalError("");
    onConfirm({ name: name.trim(), phone: digitsOnly(phone), payMethod });
  };

  const when =
    bk.startH === null
      ? ""
      : `${dateLabel(bk.date)}, ${fmtH(bk.startH)}–${fmtH(bk.startH + bk.hours)}`;

  return (
    <Modal open={open} onClose={onClose} title="Confirm your booking">
      <p className="sub" style={{ fontSize: 13.5, marginBottom: 16 }}>
        {bk.resource?.name}
        {bk.activity === "lounge" ? ` · ${bk.guests} guests` : ""} — {when} · Total {inr(total)}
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
          placeholder="98765 43210"
          value={formatMobile(phone)}
          autoComplete="tel-national"
          readOnly={!!verifiedPhone}
          onChange={(e) => setPhone(digitsOnly(e.target.value))}
          error={localError || error}
          hint={
            verifiedPhone
              ? "Verified when you signed in. Booking updates go here on WhatsApp."
              : "We send booking updates on WhatsApp."
          }
        />
        {/*
          Payment is at the counter, full stop. There is no gateway wired up
          yet, so letting a guest declare themselves "already paid online"
          would mark unpaid bookings as revenue in the day report.
        */}
        <p className="field__hint" style={{ margin: "2px 0 0" }}>
          Pay at the counter when you arrive. No card needed to hold the table.
        </p>
        <Button type="submit" block disabled={busy}>
          {busy ? "Booking…" : `Confirm · ${inr(total)}`}
        </Button>
      </form>
    </Modal>
  );
}
