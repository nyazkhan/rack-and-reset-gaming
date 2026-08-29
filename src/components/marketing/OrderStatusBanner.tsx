import { useEffect, useRef } from "react";
import type { Order } from "@/types";

const LABEL: Record<string, string> = {
  placed: "Sent to kitchen",
  preparing: "Cooking",
  ready: "Ready",
};

/** Sticky live tracker for the customer's open food tickets. */
export function OrderStatusBanner({ orders }: { orders: Order[] }) {
  const announced = useRef(new Set<string>());

  useEffect(() => {
    for (const o of orders) {
      if (o.status === "ready" && !announced.current.has(o.id)) {
        announced.current.add(o.id);
      }
    }
  }, [orders]);

  if (!orders.length) return null;

  const ready = orders.filter((o) => o.status === "ready");
  const anyReady = ready.length > 0;

  return (
    <div className={`order-banner${anyReady ? " is-ready" : ""}`} role="status" aria-live="polite">
      <div className="order-banner__title">
        {anyReady
          ? `Order ready — KOT ${ready.map((o) => `#${o.kot}`).join(", ")}`
          : "Your order is with the kitchen"}
      </div>
      <div className="order-banner__sub">
        {anyReady ? "Collect from the counter or wait for table service." : "We'll update this as it moves."}
      </div>
      <div className="order-banner__list">
        {orders.map((o) => (
          <span key={o.id} className={`order-banner__pill ${o.status}`}>
            KOT #{o.kot} · {LABEL[o.status] ?? o.status} ·{" "}
            {(o.items || [])
              .slice(0, 3)
              .map((i) => `${i.qty}× ${i.name}`)
              .join(", ")}
            {(o.items?.length ?? 0) > 3 ? "…" : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
