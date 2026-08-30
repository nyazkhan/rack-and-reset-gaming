import { useMemo, useState } from "react";
import { Button, Chip, Modal, useToast } from "@/components/ui";
import { useMenu } from "@/hooks/useMenu";
import { cartKey, useCart } from "@/hooks/useCart";
import { addOrderToBooking, counterSale } from "@/lib/counter";
import { MENU_CATEGORIES, GST_RATE } from "@/lib/constants";
import { inr } from "@/lib/formatters";
import type { Booking, MenuItem } from "@/types";

type Variant = "v" | "c";
const priceOf = (it: MenuItem, v: Variant) => (v === "c" ? it.pc : it.pv) ?? 0;
const variantLabel = (it: MenuItem, v: Variant) =>
  it.pc && it.pv ? (v === "c" ? "Chicken" : it.egg ? "Egg" : "Veg") : null;

/**
 * Counter order pad. Search-first, because a manager who has worked a month
 * knows the item name faster than they can find it in a category. Tapping +
 * adds one — no quantity dialog, speed matters more than precision here.
 */
export function FoodSheet({
  booking,
  onClose,
  onSent,
}: {
  /** null = counter sale with no table. */
  booking: Booking | null;
  onClose: () => void;
  onSent: () => void;
}) {
  const { items, loading } = useMenu();
  const cart = useCart();
  const { toast, error: toastError } = useToast();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [busy, setBusy] = useState(false);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter(
      (i) =>
        (cat === "all" || i.c === cat) &&
        (!needle || i.n.toLowerCase().includes(needle)),
    );
  }, [items, q, cat]);

  const gst = Math.round(cart.total * GST_RATE);

  const send = async () => {
    if (!cart.count) return;
    setBusy(true);
    try {
      const order = booking
        ? await addOrderToBooking(booking, cart.lines)
        : await counterSale(cart.lines);
      toast(`Sent to kitchen · KOT #${order.kot}`, "ok");
      cart.clear();
      onSent();
      onClose();
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };

  const add = (it: MenuItem, v: Variant) => {
    const price = priceOf(it, v);
    if (!price) return;
    const label = variantLabel(it, v);
    cart.add({ key: cartKey(it.n, label), name: it.n, variant: label, price, cat: String(it.c) });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={booking ? `Add food · ${booking.table}` : "Counter sale"}
      wide
    >
      <input
        placeholder="Search the menu…"
        value={q}
        autoFocus
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search the menu"
      />

      <div className="row gap-8 wrapf" style={{ margin: "14px 0 4px", overflowX: "auto" }}>
        <Chip size="sm" active={cat === "all"} onClick={() => setCat("all")}>
          All
        </Chip>
        {MENU_CATEGORIES.filter((c) => items.some((i) => i.c === c.id)).map((c) => (
          <Chip key={c.id} size="sm" active={cat === c.id} onClick={() => setCat(c.id)}>
            {c.label}
          </Chip>
        ))}
      </div>

      <div className="ct-menu">
        {loading && <p className="empty">Loading the menu…</p>}
        {!loading && shown.length === 0 && <p className="empty">Nothing matches “{q}”.</p>}

        {shown.map((it) => {
          const variants: Variant[] = (["v", "c"] as Variant[]).filter((v) => priceOf(it, v) > 0);
          return (
            <div className={`ct-mitem${it.off ? " is-off" : ""}`} key={`${it.n}-${it.c}`}>
              <div className="grow">
                <b>{it.n}</b>
                <span className="ct-mitem__pr">
                  {it.off
                    ? "86'd today"
                    : variants
                        .map((v) => `${variantLabel(it, v) ?? "Add"} ${inr(priceOf(it, v))}`)
                        .join(" · ")}
                </span>
              </div>

              {it.off ? (
                <span className="status status--neutral">Off</span>
              ) : (
                <div className="row gap-6">
                  {variants.map((v) => {
                    const key = cartKey(it.n, variantLabel(it, v));
                    const qty = cart.qtyOf(key);
                    return qty > 0 ? (
                      <span className="qty" key={v}>
                        <button onClick={() => cart.setQty(key, qty - 1)} aria-label={`Remove one ${it.n}`}>
                          −
                        </button>
                        <span>{qty}</span>
                        <button onClick={() => cart.setQty(key, qty + 1)} aria-label={`Add one ${it.n}`}>
                          +
                        </button>
                      </span>
                    ) : (
                      <button
                        key={v}
                        className="ct-add"
                        onClick={() => add(it, v)}
                        aria-label={`Add ${it.n}${variantLabel(it, v) ? ` ${variantLabel(it, v)}` : ""}`}
                      >
                        {variants.length > 1 ? (variantLabel(it, v) ?? "+")[0] : "+"}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="ct-sendbar">
        <div>
          <b style={{ fontSize: 17 }}>{inr(cart.total + gst)}</b>
          <div className="field__hint" style={{ margin: 0 }}>
            {cart.count} item{cart.count === 1 ? "" : "s"} · incl. {inr(gst)} GST
          </div>
        </div>
        <Button size="lg" disabled={busy || !cart.count} onClick={() => void send()}>
          {busy ? "Sending…" : "Send to kitchen"}
        </Button>
      </div>
    </Modal>
  );
}
