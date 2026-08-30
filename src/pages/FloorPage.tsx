import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Skeleton } from "@/components/ui";
import { LogoBadge } from "@/components/layout/Logo";
import { SeatSheet } from "@/components/counter/SeatSheet";
import { TableSheet } from "@/components/counter/TableSheet";
import { FoodSheet } from "@/components/counter/FoodSheet";
import { SettledStrip } from "@/components/counter/SettledStrip";
import { useResources } from "@/hooks/useResources";
import { useFloor } from "@/hooks/useFloor";
import { useAuth } from "@/hooks/useAuth";
import { canSeeAdmin } from "@/lib/roles";
import { fmtH, inr } from "@/lib/formatters";
import type { FloorTable } from "@/hooks/useFloor";
import type { Booking } from "@/types";

/**
 * Its own component so the tick stays local. As a hook on the page it
 * re-rendered every card, every sheet and every open input once a second.
 */
function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="ct-clock">
      {now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}
    </span>
  );
}

function TableCard({ t, onOpen }: { t: FloorTable; onOpen: (t: FloorTable) => void }) {
  const b = t.booking;
  return (
    <button
      className={`ct-card is-${t.state}${t.booking && t.minutesLeft <= 0 ? " is-over" : ""}`}
      onClick={() => onOpen(t)}
    >
      <b>{t.resource.name}</b>
      <span className="ct-card__who">
        {b
          ? `${b.name || "Walk-in"}${b.guests ? ` · ${b.guests} guests` : ""}`
          : t.next
            ? `Booked ${fmtH(t.next.startH)}`
            : `Free · ${inr(t.resource.rate)}/hr`}
      </span>
      <span className="ct-card__foot">
        {b ? (
          <>
            <span className="ct-card__amt">{inr(t.bill?.total ?? 0)}</span>
            <span className="ct-card__rem">
              {t.minutesLeft > 0 ? `${t.minutesLeft}m left` : `over ${Math.abs(t.minutesLeft)}m`}
            </span>
          </>
        ) : (
          <span className="ct-card__cta">Seat someone →</span>
        )}
      </span>
    </button>
  );
}

/**
 * The counter screen. Everything a manager does for a walk-in is one tap from
 * here: seat them, take their order, extend, settle. Deliberately its own
 * route so the counter device can sit on it all evening.
 */
export function FloorPage() {
  const { role } = useAuth();
  const { resources, rateRules, loading: loadingResources } = useResources();
  const floor = useFloor(resources);

  const [seating, setSeating] = useState<FloorTable | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [feeding, setFeeding] = useState<Booking | null>(null);
  const [counterSale, setCounterSale] = useState(false);

  // Only one sheet at a time: stacking two modals means two overlays, two
  // focus traps and two scroll locks fighting each other.
  const openFoodFor = useCallback((b: Booking) => {
    setOpen(null);
    setFeeding(b);
  }, []);

  // Closing the food pad returns to the table it was opened from, so the
  // manager lands back on the updated bill rather than the bare floor.
  const closeFood = useCallback(() => {
    setFeeding((b) => {
      if (b?.resourceId) setOpen(b.resourceId);
      return null;
    });
  }, []);

  // Track the open table by id so it follows live updates rather than freezing.
  const openTable = useMemo(
    () => floor.tables.find((t) => t.resource.id === open) ?? null,
    [floor.tables, open],
  );

  const pick = useCallback((t: FloorTable) => {
    if (t.booking) setOpen(t.resource.id);
    else setSeating(t);
  }, []);

  const firstFree = floor.tables.find((t) => t.state !== "busy") ?? null;

  return (
    <div className="ct">
      <header className="ct-top">
        <div className="row gap-14">
          <LogoBadge size={34} />
          <Clock />
        </div>

        <div className="ct-stats">
          <span>
            <b>{floor.busyCount}</b>
            <span>in play</span>
          </span>
          <span>
            <b>{floor.freeCount}</b>
            <span>free</span>
          </span>
          <span>
            <b>{inr(floor.openTotal)}</b>
            <span>open tabs</span>
          </span>
          {floor.overdue > 0 && (
            <span className="ct-stat--warn">
              <b>{floor.overdue}</b>
              <span>to settle</span>
            </span>
          )}
          <span>
            <b>{floor.upcoming}</b>
            <span>booked later</span>
          </span>
        </div>

        <div className="row gap-8 wrapf">
          <Button size="sm" variant="ghost" onClick={() => setCounterSale(true)}>
            Counter sale
          </Button>
          <Button size="sm" disabled={!firstFree} onClick={() => firstFree && setSeating(firstFree)}>
            Seat a guest
          </Button>
          <Link to="/kitchen">
            <Button size="sm" variant="ghost">
              Kitchen
            </Button>
          </Link>
          {canSeeAdmin(role) && (
            <Link to="/admin">
              <Button size="sm" variant="ghost">
                Admin
              </Button>
            </Link>
          )}
        </div>
      </header>

      <div className="ct-floor">
        {loadingResources
          ? Array.from({ length: 7 }, (_, i) => <Skeleton key={i} h={118} r={13} />)
          : floor.tables.map((t) => <TableCard key={t.resource.id} t={t} onOpen={pick} />)}
      </div>

      <SettledStrip settled={floor.settled} orders={floor.orders} takings={floor.takings} />

      {!loadingResources && floor.tables.length === 0 && (
        <p className="empty">No tables configured. Add them in Admin → Resources.</p>
      )}

      <SeatSheet
        table={seating}
        rateRules={rateRules}
        onClose={() => setSeating(null)}
        onSeated={() => setSeating(null)}
      />

      {openTable?.booking && (
        <TableSheet
          table={openTable}
          orders={floor.orders}
          rateRules={rateRules}
          onClose={() => setOpen(null)}
          onAddFood={() => openTable.booking && openFoodFor(openTable.booking)}
          onChanged={() => undefined}
        />
      )}

      {feeding && <FoodSheet booking={feeding} onClose={closeFood} onSent={closeFood} />}

      {counterSale && (
        <FoodSheet
          booking={null}
          onClose={() => setCounterSale(false)}
          onSent={() => setCounterSale(false)}
        />
      )}
    </div>
  );
}

export default FloorPage;
