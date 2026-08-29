import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, isDemo } from "@/services/firebase";
import { todayStr } from "@/lib/formatters";
import type { Order } from "@/types";

const LIVE: Order["status"][] = ["placed", "preparing", "ready"];

/** Live subscription to the signed-in customer's open orders for today. */
export function useMyOrders(uid: string | null | undefined): Order[] {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!uid || isDemo()) {
      setOrders([]);
      return;
    }
    const q = query(
      collection(db(), "orders"),
      where("uid", "==", uid),
      where("date", "==", todayStr()),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }) as Order)
          .filter((o) => LIVE.includes(o.status))
          .sort((a, b) => (a.kot || 0) - (b.kot || 0));
        setOrders(list);
      },
      (e) => console.warn("Order subscription failed", e),
    );
    return unsub;
  }, [uid]);

  return orders;
}
