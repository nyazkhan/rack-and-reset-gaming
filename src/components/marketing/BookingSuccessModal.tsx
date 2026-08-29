import { Link } from "react-router-dom";
import { Button, Modal } from "@/components/ui";
import { dateLabel, fmtH, inr } from "@/lib/formatters";
import type { Booking } from "@/types";

export function BookingSuccessModal({
  booking,
  onClose,
}: {
  booking: Booking | null;
  onClose: () => void;
}) {
  if (!booking) return null;
  const guests = booking.guests ? ` · ${booking.guests} guests` : "";

  return (
    <Modal open onClose={onClose} title="You're booked">
      <p
        className="num"
        style={{ fontSize: 30, color: "var(--accent-soft)", letterSpacing: ".08em", marginBottom: 10 }}
      >
        {booking.code}
      </p>
      <p className="sub" style={{ fontSize: 14 }}>
        {booking.table}
        {guests} · {dateLabel(booking.date)}, {fmtH(booking.startH)}–
        {fmtH(booking.startH + booking.hours)} · {inr(booking.total)} (
        {booking.payMethod === "venue" ? "pay at venue" : "paid online"})
        {booking.kot ? ` · KOT #${booking.kot}` : ""}
      </p>
      <p className="field__hint" style={{ marginTop: 12 }}>
        Show this code at the counter. You can cancel free up to two hours before your slot.
      </p>
      <div className="stack gap-8" style={{ marginTop: 18 }}>
        <Link to="/dashboard">
          <Button block>View my bookings</Button>
        </Link>
        <Button block variant="ghost" onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  );
}
