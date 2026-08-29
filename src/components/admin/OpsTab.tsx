import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { Button, Card, useToast } from "@/components/ui";
import { KpiRow } from "./KpiRow";
import { db, isDemo } from "@/services/firebase";
import { inr, pad, shiftDate, todayStr } from "@/lib/formatters";
import { isActive } from "@/lib/analytics";
import type { Booking } from "@/types";

interface Expense {
  id: string;
  label: string;
  amount: number;
  cat: string;
  date: string;
}

interface Shift {
  id: string;
  name: string;
  role: string;
  date: string;
  clockIn: string;
  clockOut: string | null;
}

const EXPENSE_CATS = ["stock", "salary", "rent", "utilities", "repairs", "other"];
const SHIFT_ROLES = ["floor", "kitchen", "bar", "manager"];

const hhmm = () => {
  const n = new Date();
  return `${pad(n.getHours())}:${pad(n.getMinutes())}`;
};

export function OpsTab({ bookings }: { bookings: Booking[] }) {
  const { toast, error: toastError } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);

  const [exLabel, setExLabel] = useState("");
  const [exAmount, setExAmount] = useState("");
  const [exCat, setExCat] = useState(EXPENSE_CATS[0]!);
  const [shName, setShName] = useState("");
  const [shRole, setShRole] = useState(SHIFT_ROLES[0]!);

  useEffect(() => {
    if (isDemo()) return;
    return onSnapshot(
      query(collection(db(), "expenses"), orderBy("date", "desc"), limit(100)),
      (snap) => setExpenses(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Expense)),
      (e) => console.warn("Expenses feed failed", e),
    );
  }, []);

  useEffect(() => {
    if (isDemo()) return;
    return onSnapshot(
      query(collection(db(), "shifts"), where("date", "==", todayStr())),
      (snap) => setShifts(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Shift)),
      (e) => console.warn("Shifts feed failed", e),
    );
  }, []);

  // 30-day profit view: revenue booked minus expenses logged.
  const kpis = useMemo(() => {
    const from = shiftDate(todayStr(), -29);
    const rev = bookings
      .filter((b) => b.date >= from && isActive(b))
      .reduce((a, b) => a + (b.total || 0), 0);
    const exp = expenses
      .filter((e) => (e.date || "") >= from)
      .reduce((a, e) => a + (e.amount || 0), 0);
    return { rev, exp, profit: rev - exp };
  }, [bookings, expenses]);

  const addExpense = useCallback(async () => {
    const amount = Number(exAmount);
    if (!exLabel.trim() || !(amount > 0)) {
      toast("Label and a positive amount are required.", "error");
      return;
    }
    try {
      await addDoc(collection(db(), "expenses"), {
        label: exLabel.trim(),
        amount,
        cat: exCat,
        date: todayStr(),
        createdAt: serverTimestamp(),
      });
      setExLabel("");
      setExAmount("");
    } catch (e) {
      toastError(e);
    }
  }, [exLabel, exAmount, exCat, toast, toastError]);

  const clockIn = useCallback(async () => {
    if (!shName.trim()) {
      toast("Name is required.", "error");
      return;
    }
    try {
      await addDoc(collection(db(), "shifts"), {
        name: shName.trim(),
        role: shRole,
        date: todayStr(),
        clockIn: hhmm(),
        clockOut: null,
        createdAt: serverTimestamp(),
      });
      setShName("");
    } catch (e) {
      toastError(e);
    }
  }, [shName, shRole, toast, toastError]);

  return (
    <div className="section-gap">
      <KpiRow
        items={[
          { label: "Revenue (30d)", value: kpis.rev, money: true },
          { label: "Expenses (30d)", value: kpis.exp, money: true },
          { label: "Profit (30d)", value: kpis.profit, money: true },
        ]}
      />

      <Card>
        <div className="panel-head">
          <div>
            <h3 className="panel-title" style={{ fontSize: 17 }}>
              Expenses
            </h3>
            <p className="panel-sub">Logged against today unless edited in Firestore</p>
          </div>
        </div>

        <div className="filters">
          <input
            placeholder="Expense label"
            value={exLabel}
            onChange={(e) => setExLabel(e.target.value)}
            aria-label="Expense label"
          />
          <input
            type="number"
            min={0}
            placeholder="₹"
            value={exAmount}
            onChange={(e) => setExAmount(e.target.value)}
            aria-label="Expense amount"
            style={{ minWidth: 100 }}
          />
          <select value={exCat} onChange={(e) => setExCat(e.target.value)} aria-label="Expense category">
            {EXPENSE_CATS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <Button size="sm" onClick={() => void addExpense()}>
            Log expense
          </Button>
        </div>

        {expenses.length === 0 ? (
          <p className="empty">No expenses logged</p>
        ) : (
          expenses.map((e) => (
            <div className="drow" key={e.id}>
              <div className="drow__main">
                <b>{e.label}</b>
                <div className="drow__meta">
                  {e.cat} · {e.date}
                </div>
              </div>
              <div className="row gap-10">
                <span className="num">{inr(e.amount)}</span>
                <Button
                  size="xs"
                  variant="ghost"
                  aria-label={`Delete ${e.label}`}
                  onClick={() => void deleteDoc(doc(db(), "expenses", e.id)).catch(toastError)}
                >
                  ×
                </Button>
              </div>
            </div>
          ))
        )}
      </Card>

      <Card>
        <div className="panel-head">
          <div>
            <h3 className="panel-title" style={{ fontSize: 17 }}>
              Shifts today
            </h3>
          </div>
        </div>

        <div className="filters">
          <input
            placeholder="Staff name"
            value={shName}
            onChange={(e) => setShName(e.target.value)}
            aria-label="Staff name"
          />
          <select value={shRole} onChange={(e) => setShRole(e.target.value)} aria-label="Shift role">
            {SHIFT_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <Button size="sm" onClick={() => void clockIn()}>
            Clock in
          </Button>
        </div>

        {shifts.length === 0 ? (
          <p className="empty">No shifts today</p>
        ) : (
          shifts.map((s) => (
            <div className="drow" key={s.id}>
              <div className="drow__main">
                <b>{s.name}</b> · {s.role}
                <div className="drow__meta">
                  {s.clockIn || "?"} → {s.clockOut || "on shift"}
                </div>
              </div>
              {s.clockOut ? (
                <span className="status status--ok">DONE</span>
              ) : (
                <Button
                  size="xs"
                  variant="quiet"
                  onClick={() =>
                    void updateDoc(doc(db(), "shifts", s.id), { clockOut: hhmm() }).catch(toastError)
                  }
                >
                  Clock out
                </Button>
              )}
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
