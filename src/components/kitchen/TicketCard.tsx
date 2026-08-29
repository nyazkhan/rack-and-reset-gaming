import { Button } from "@/components/ui";
import { minutesSince } from "@/lib/formatters";
import { nextOrderStatus } from "@/lib/orders";
import type { Order, OrderStatus } from "@/types";

/** Minutes on the pass before a ticket is flagged. */
export const LATE = 12;
export const VERY_LATE = 24;

export const lateness = (o: Order): "" | "late" | "very-late" => {
  const m = minutesSince(o.placedAt);
  if (m >= VERY_LATE) return "very-late";
  if (m >= LATE) return "late";
  return "";
};

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  placed: "Start cooking",
  preparing: "Mark ready",
  ready: "Mark served",
};

export function TicketCard({
  order,
  station,
  inline,
  onAdvance,
}: {
  order: Order;
  /** Active station filter, so the badge only shows when it adds information. */
  station: string;
  inline?: boolean;
  onAdvance: (o: Order, next: OrderStatus) => void;
}) {
  const late = lateness(order);
  const mins = minutesSince(order.placedAt);
  const next = nextOrderStatus(order.status);

  const items =
    station === "all"
      ? order.items || []
      : (order.items || []).filter((it) => (it.station || order.station || "kitchen") === station);

  const body = (
    <>
      <div className="ticket__head">
        <span className="ticket__kot">KOT #{order.kot || "—"}</span>
        <span className={`ticket__age${late ? ` is-${late}` : ""}`}>{mins}m</span>
      </div>
      <div className="ticket__where">
        {order.resource || "Counter"}
        {order.station === "bar" && <span className="badge bar" style={{ marginLeft: 6 }}>bar</span>}
      </div>
      <div className="ticket__items">
        {items.map((it, i) => (
          <div className="ticket__item" key={`${it.name}-${i}`}>
            <span className="ticket__qty">{it.qty}×</span>
            <span>
              {it.name}
              {it.variant ? ` · ${it.variant}` : ""}
              {station === "all" && it.station === "bar" && (
                <span className="badge bar" style={{ marginLeft: 6 }}>
                  bar
                </span>
              )}
              {it.note && <span className="ticket__note">“{it.note}”</span>}
            </span>
          </div>
        ))}
      </div>
    </>
  );

  const action = next && (
    <div className="ticket__actions">
      <Button size="sm" block={!inline} onClick={() => onAdvance(order, next)}>
        {ACTION_LABEL[order.status] ?? "Advance"}
      </Button>
    </div>
  );

  return (
    <article className={`ticket${late ? ` ticket--${late}` : ""}`}>
      {inline ? (
        <>
          <div>{body}</div>
          {action}
        </>
      ) : (
        <>
          {body}
          {action}
        </>
      )}
    </article>
  );
}
