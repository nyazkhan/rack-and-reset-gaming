import { Button, Drawer } from "@/components/ui";
import { inr } from "@/lib/formatters";
import { GST_RATE } from "@/lib/constants";
import type { CartApi } from "@/hooks/useCart";

interface Props {
  cart: CartApi;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  /** Attach the cart to the booking form. */
  onAddToBooking: () => void;
  /** Send the cart straight to the kitchen for a live table. */
  onOrderNow: () => void;
}

/** Floating cart button plus the bottom-sheet review drawer. */
export function CartBar({ cart, open, onOpen, onClose, onAddToBooking, onOrderNow }: Props) {
  if (!cart.count) return null;

  const gst = Math.round(cart.total * GST_RATE);

  return (
    <>
      <button className="fab" onClick={onOpen}>
        <span aria-hidden="true">▤</span>
        {cart.count} item{cart.count > 1 ? "s" : ""} · {inr(cart.total)}
      </button>

      <Drawer open={open} onClose={onClose} title="Your order">
        {cart.lines.map((l) => (
          <div className="cart-line" key={l.key}>
            <div className="grow">
              <div className="cart-line__name">
                {l.name}
                {l.variant ? ` · ${l.variant}` : ""}
              </div>
              <div className="cart-line__price">
                {l.qty} × {inr(l.price)}
              </div>
            </div>
            <span className="qty">
              <button onClick={() => cart.setQty(l.key, l.qty - 1)} aria-label={`Remove one ${l.name}`}>
                −
              </button>
              <span>{l.qty}</span>
              <button onClick={() => cart.setQty(l.key, l.qty + 1)} aria-label={`Add one ${l.name}`}>
                +
              </button>
            </span>
          </div>
        ))}

        <div className="sumline" style={{ marginTop: 10 }}>
          <span>Food</span>
          <span>{inr(cart.total)}</span>
        </div>
        <div className="sumline">
          <span>GST 5%</span>
          <span>{inr(gst)}</span>
        </div>
        <div className="sumline total">
          <span>Total</span>
          <span>{inr(cart.total + gst)}</span>
        </div>

        <div className="stack gap-8" style={{ marginTop: 16 }}>
          <Button block onClick={onAddToBooking}>
            Add to my booking
          </Button>
          <Button block variant="ghost" onClick={onOrderNow}>
            Order to my table now
          </Button>
          <Button block variant="quiet" size="sm" onClick={cart.clear}>
            Clear cart
          </Button>
        </div>
      </Drawer>
    </>
  );
}
