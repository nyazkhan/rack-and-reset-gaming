import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { useOrders, OPEN_STATUSES } from "@/hooks/useOrders";
import { Button, Chip, useToast } from "@/components/ui";
import { TicketCard } from "@/components/kitchen/TicketCard";
import { TicketColumn } from "@/components/kitchen/TicketColumn";
import { setOrderStatus } from "@/lib/orders";
import { beep } from "@/lib/ticketAlert";
import { canSeeAdmin } from "@/lib/roles";
import { minutesSince, toDate } from "@/lib/formatters";
import { db, isDemo } from "@/services/firebase";
import { demoMenu } from "@/lib/demoData";
import type { MenuDoc, Order, OrderStatus } from "@/types";

const STATIONS = [
  { id: "all", label: "All" },
  { id: "kitchen", label: "Kitchen" },
  { id: "bar", label: "Bar" },
];

const byAge = (a: Order, b: Order) => minutesSince(b.placedAt) - minutesSince(a.placedAt);

function useClock(): string {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** Live 86 list. Toggling `available` here removes the item from the public menu. */
function useMenuDocs(): MenuDoc[] {
  const [items, setItems] = useState<MenuDoc[]>(() => (isDemo() ? demoMenu() : []));
  useEffect(() => {
    if (isDemo()) return;
    return onSnapshot(
      collection(db(), "menu"),
      (snap) =>
        setItems(
          snap.docs
            .map((d) => ({ id: d.id, ...d.data() }) as MenuDoc)
            .sort((a, b) => String(a.cat).localeCompare(String(b.cat)) || String(a.name).localeCompare(String(b.name))),
        ),
      (e) => console.warn("86 list failed", e),
    );
  }, []);
  return items;
}

export function KitchenPage() {
  const { theme } = useTheme();
  const { role } = useAuth();
  const { toast, error: toastError } = useToast();
  const { orders, error, newTicketCount } = useOrders();
  const menu = useMenuDocs();
  const clock = useClock();

  const [station, setStation] = useState("all");
  const [sound, setSound] = useState(true);
  const [flash, setFlash] = useState(false);
  // Re-render once a minute so ticket ages and late flags stay honest.
  const [, setTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  const seen = useRef(newTicketCount);
  useEffect(() => {
    if (newTicketCount === seen.current) return;
    seen.current = newTicketCount;
    if (sound) beep();
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 600);
    return () => clearTimeout(t);
  }, [newTicketCount, sound]);

  const visible = useMemo(() => {
    if (station === "all") return orders;
    return orders.filter(
      (o) =>
        (o.station || "kitchen") === station ||
        (o.items || []).some((it) => (it.station || "kitchen") === station),
    );
  }, [orders, station]);

  const open = useMemo(
    () => visible.filter((o) => OPEN_STATUSES.includes(o.status)),
    [visible],
  );
  const by = useCallback(
    (s: OrderStatus) => open.filter((o) => o.status === s).sort(byAge),
    [open],
  );

  const served = useMemo(() => visible.filter((o) => o.status === "served"), [visible]);

  const recent = useMemo(() => {
    const twoH = Date.now() - 2 * 60 * 60 * 1000;
    return served
      .filter((o) => (toDate(o.servedAt)?.getTime() ?? 0) >= twoH)
      .sort((a, b) => (toDate(b.servedAt)?.getTime() ?? 0) - (toDate(a.servedAt)?.getTime() ?? 0))
      .slice(0, 20);
  }, [served]);

  const itemsOut = served.reduce(
    (a, o) => a + (o.items || []).reduce((x, it) => x + (it.qty || 0), 0),
    0,
  );

  const advance = useCallback(
    async (o: Order, next: OrderStatus) => {
      try {
        await setOrderStatus(o.id, next);
      } catch (e) {
        toastError(e);
      }
    },
    [toastError],
  );

  const toggle86 = useCallback(
    async (m: MenuDoc) => {
      const nextAvailable = m.available === false;
      try {
        await updateDoc(doc(db(), "menu", m.id), { available: nextAvailable });
        toast(`${m.name} ${nextAvailable ? "back on" : "86'd"}`, "ok");
      } catch (e) {
        toastError(e);
      }
    },
    [toast, toastError],
  );

  const board = theme.layout.kitchenBoard;

  const columns =
    board === "single-queue"
      ? [
          {
            title: "Priority queue · longest wait first",
            empty: "Nothing on the pass",
            list: [...open].sort(byAge),
            inline: true,
          },
        ]
      : board === "2-column-wide"
        ? [
            {
              title: "New + cooking",
              empty: "Waiting for tickets…",
              list: [...by("placed"), ...by("preparing")].sort(byAge),
              inline: false,
            },
            { title: "Ready to run", empty: "Nothing to run", list: by("ready"), inline: false },
          ]
        : [
            { title: "New", empty: "Waiting for tickets…", list: by("placed"), inline: false },
            { title: "Preparing", empty: "Nothing cooking", list: by("preparing"), inline: false },
            { title: "Ready", empty: "Nothing to run", list: by("ready"), inline: false },
          ];

  return (
    <div className={`kot${flash ? " is-flash" : ""}`}>
      <header className="kot__top">
        <div className="row gap-12 wrapf">
          <span className="kot__clock">{clock}</span>
          <div className="row gap-6" role="group" aria-label="Station filter">
            {STATIONS.map((s) => (
              <Chip key={s.id} size="sm" active={station === s.id} onClick={() => setStation(s.id)}>
                {s.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="kot__stats">
          <span>
            <b>{open.length}</b> open
          </span>
          <span>
            <b>{served.length}</b> done
          </span>
          <span>
            <b>{itemsOut}</b> items out
          </span>
        </div>

        <div className="row gap-8">
          <Chip size="sm" active={sound} onClick={() => setSound((v) => !v)}>
            {sound ? "🔔 Sound on" : "🔕 Muted"}
          </Chip>
          {canSeeAdmin(role) && (
            <Link to="/admin">
              <Button size="sm" variant="ghost">
                Admin
              </Button>
            </Link>
          )}
        </div>
      </header>

      {error && (
        <p className="field__error" style={{ padding: "8px 14px" }} role="alert">
          Queue error: {error}
        </p>
      )}

      <div className={`kot__board kot__board--${board}`}>
        {columns.map((c) => (
          <TicketColumn key={c.title} title={c.title} count={c.list.length} empty={c.empty}>
            {c.list.map((o) => (
              <TicketCard
                key={o.id}
                order={o}
                station={station}
                inline={c.inline}
                onAdvance={(order, next) => void advance(order, next)}
              />
            ))}
          </TicketColumn>
        ))}
      </div>

      <div className="kot__bottom">
        <div className="kot__panel">
          <h3>86 the menu</h3>
          {menu.length === 0 ? (
            <p className="empty">Menu not loaded.</p>
          ) : (
            menu.map((m) => (
              <div className={`m86${m.available === false ? " is-off" : ""}`} key={m.id}>
                <span>
                  {m.name}
                  <span className="badge" style={{ marginLeft: 6 }}>
                    {m.cat}
                  </span>
                </span>
                <button
                  className={`tgl${m.available !== false ? " is-on" : ""}`}
                  onClick={() => void toggle86(m)}
                  aria-pressed={m.available !== false}
                  aria-label={`${m.available === false ? "Restore" : "86"} ${m.name}`}
                />
              </div>
            ))
          )}
        </div>

        <div className="kot__panel">
          <h3>Recently served</h3>
          {recent.length === 0 ? (
            <p className="empty">No recent served tickets</p>
          ) : (
            recent.map((o) => {
              const n = (o.items || []).reduce((a, x) => a + (x.qty || 0), 0);
              return (
                <div className="hist-row" key={o.id}>
                  <div>
                    <b>{o.resource || "Counter"}</b> · KOT #{o.kot || "—"}
                    <div className="muted" style={{ fontSize: 12 }}>
                      {n} item{n === 1 ? "" : "s"}
                    </div>
                  </div>
                  <span className="muted">served</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export default KitchenPage;
