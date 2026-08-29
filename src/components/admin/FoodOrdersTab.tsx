import { useCallback, useMemo, useState } from "react";
import { Button, Card, Chip, EmptyState, StatusBadge, useToast } from "@/components/ui";
import { ORDER_FLOW, nextOrderStatus, setOrderStatus } from "@/lib/orders";
import { inr, minutesSince } from "@/lib/formatters";
import type { Order, OrderStatus } from "@/types";

const FILTERS: (OrderStatus | "open" | "all")[] = ["open", "placed", "preparing", "ready", "served", "all"];

export function FoodOrdersTab({ orders }: { orders: Order[] }) {
  const { error: toastError } = useToast();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("open");

  const rows = useMemo(() => {
    let list = orders;
    if (filter === "open") list = list.filter((o) => ORDER_FLOW.slice(0, 3).includes(o.status));
    else if (filter !== "all") list = list.filter((o) => o.status === filter);
    return [...list].sort((a, b) => (b.kot || 0) - (a.kot || 0));
  }, [orders, filter]);

  const advance = useCallback(
    async (o: Order) => {
      const next = nextOrderStatus(o.status);
      if (!next) return;
      try {
        await setOrderStatus(o.id, next);
      } catch (e) {
        toastError(e);
      }
    },
    [toastError],
  );

  return (
    <div className="section-gap">
      <div className="filters">
        {FILTERS.map((f) => (
          <Chip key={f} size="sm" active={filter === f} onClick={() => setFilter(f)}>
            {f[0]!.toUpperCase() + f.slice(1)}
          </Chip>
        ))}
      </div>

      <Card>
        {rows.length === 0 ? (
          <EmptyState icon="▤" message="No orders match this filter." />
        ) : (
          rows.map((o) => (
            <div className="drow" key={o.id}>
              <div className="drow__main">
                <b className="num">KOT #{o.kot || "—"}</b>
                <div className="drow__meta">
                  {o.resource || "Counter"} ·{" "}
                  {(o.items || []).map((i) => `${i.qty}× ${i.name}`).join(", ")} ·{" "}
                  {inr(o.amount + o.gst)} · {minutesSince(o.placedAt)}m ago
                </div>
              </div>
              <div className="row gap-8">
                <StatusBadge status={o.status} />
                {nextOrderStatus(o.status) && (
                  <Button size="xs" variant="quiet" onClick={() => void advance(o)}>
                    → {nextOrderStatus(o.status)}
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
