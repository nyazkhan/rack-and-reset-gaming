import { useEffect, useRef, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, isDemo } from "@/services/firebase";
import { todayStr } from "@/lib/formatters";
import { demoOrders } from "@/lib/demoData";
import type { Order } from "@/types";

export const OPEN_STATUSES: Order["status"][] = ["placed", "preparing", "ready"];

export interface OrdersFeed {
  orders: Order[];
  error: string;
  /** Fires once per newly-arrived ticket, after the first snapshot. */
  newTicketCount: number;
}

/** Live feed of one day's orders, with new-ticket detection for the KOT board. */
export function useOrders(date: string = todayStr()): OrdersFeed {
  const [orders, setOrders] = useState<Order[]>(() => (isDemo() ? demoOrders() : []));
  const [error, setError] = useState("");
  const [newTicketCount, setNewTicketCount] = useState(0);
  const known = useRef<Set<string> | null>(null);

  useEffect(() => {
    known.current = null;
    if (isDemo()) {
      setOrders(demoOrders());
      return;
    }

    const q = query(collection(db(), "orders"), where("date", "==", date));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
        const ids = new Set(list.map((o) => o.id));
        if (known.current === null) {
          // First snapshot is the existing backlog, not new arrivals.
          known.current = ids;
        } else {
          const fresh = list.filter((o) => !known.current!.has(o.id) && o.status === "placed");
          known.current = ids;
          if (fresh.length) setNewTicketCount((n) => n + fresh.length);
        }
        setOrders(list);
        setError("");
      },
      (e) => setError(e.message),
    );
    return unsub;
  }, [date]);

  return { orders, error, newTicketCount };
}
