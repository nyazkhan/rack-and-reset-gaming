import { Button, EmptyState, Modal } from "@/components/ui";
import { GST_RATE } from "@/lib/constants";
import { fmtH, inr } from "@/lib/formatters";
import type { CartApi } from "@/hooks/useCart";
import type { Booking } from "@/types";

/** Order-while-playing: sends the cart to the kitchen against a live booking. */
export function OrderToTableModal({
  open,
  onClose,
  cart,
  liveBooking,
  busy,
  error,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  cart: CartApi;
  liveBooking: Booking | null;
  busy: boolean;
  error: string;
  onSend: () => void;
}) {
  const gst = Math.round(cart.total * GST_RATE);

  return (
    <Modal open={open} onClose={onClose} title="Order to your table">
      {!liveBooking ? (
        <EmptyState
          icon="◷"
          message="We can't find a table booked to you right now. Book a slot first, or ask a staff member to place the order."
          action={
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
          }
        />
      ) : (
        <>
          <p className="sub" style={{ fontSize: 13.5 }}>
            Sending to <b>{liveBooking.table}</b> · {fmtH(liveBooking.startH)}–
            {fmtH(liveBooking.startH + liveBooking.hours)}
          </p>

          <div style={{ margin: "16px 0" }}>
            {cart.lines.map((l) => (
              <div className="sumline" key={l.key}>
                <span>
                  {l.qty}× {l.name}
                  {l.variant ? ` · ${l.variant}` : ""}
                </span>
                <span>{inr(l.qty * l.price)}</span>
              </div>
            ))}
            <div className="sumline">
              <span>GST 5%</span>
              <span>{inr(gst)}</span>
            </div>
            <div className="sumline total">
              <span>Total</span>
              <span>{inr(cart.total + gst)}</span>
            </div>
          </div>

          {error && (
            <p className="field__error" role="alert">
              {error}
            </p>
          )}

          <Button block disabled={busy || !cart.count} onClick={onSend}>
            {busy ? "Sending…" : "Send to kitchen"}
          </Button>
          <p className="field__hint" style={{ textAlign: "center" }}>
            Added to your table bill. Pay everything together at the counter.
          </p>
        </>
      )}
    </Modal>
  );
}
