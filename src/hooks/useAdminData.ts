import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, isDemo } from "@/services/firebase";
import { shiftDate, todayStr } from "@/lib/formatters";
import { demoBookings, demoCustomers, demoOrders, demoRoles } from "@/lib/demoData";
import type { Booking, Customer, Order } from "@/types";

/** Roles docs, keyed by uid. */
export interface RoleDoc {
  id: string;
  role: string;
  email?: string;
  name?: string;
}

function useCollection<T>(
  path: string,
  map: (id: string, data: Record<string, unknown>) => T,
  constraint?: { field: string; op: "=="| ">="; value: unknown },
  /** Sample rows served in preview mode. */
  demo?: () => T[],
): { rows: T[]; error: string; loading: boolean } {
  const [rows, setRows] = useState<T[]>(() => (isDemo() && demo ? demo() : []));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(!isDemo());

  const cField = constraint?.field;
  const cOp = constraint?.op;
  const cValue = constraint?.value;

  useEffect(() => {
    if (isDemo()) {
      setLoading(false);
      return;
    }
    const base = collection(db(), path);
    const q = cField ? query(base, where(cField, cOp!, cValue)) : base;
    const unsub = onSnapshot(
      q,
      (snap) => {
        setRows(snap.docs.map((d) => map(d.id, d.data())));
        setError("");
        setLoading(false);
      },
      (e) => {
        setError(e.message);
        setLoading(false);
      },
    );
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, cField, cOp, cValue]);

  return { rows, error, loading };
}

/** Bookings from 90 days back — enough for every range preset plus comparison. */
export function useBookingsFeed() {
  const since = shiftDate(todayStr(), -90);
  const { rows, error, loading } = useCollection<Booking>(
    "bookings",
    (id, d) => ({ id, ...d }) as Booking,
    { field: "date", op: ">=", value: since },
    demoBookings,
  );
  return { bookings: rows, error, loading };
}

export function useOrdersFeed(date = todayStr()) {
  const { rows, error, loading } = useCollection<Order>(
    "orders",
    (id, d) => ({ id, ...d }) as Order,
    { field: "date", op: "==", value: date },
    demoOrders,
  );
  return { orders: rows, error, loading };
}

export function useCustomersFeed() {
  const { rows, error, loading } = useCollection<Customer>(
    "customers",
    (id, d) => ({ id, ...d }) as Customer,
    undefined,
    demoCustomers,
  );
  return { customers: rows, error, loading };
}

export function useRolesFeed() {
  const { rows, error, loading } = useCollection<RoleDoc>(
    "roles",
    (id, d) => ({ id, ...d }) as RoleDoc,
    undefined,
    demoRoles,
  );
  return { roles: rows, error, loading };
}
