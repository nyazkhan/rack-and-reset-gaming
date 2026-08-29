import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Card, Chip } from "@/components/ui";
import { KpiRow } from "./KpiRow";
import { RevenueChart } from "./RevenueChart";
import { Heatmap } from "./Heatmap";
import {
  delta,
  gstSummary,
  heatmap,
  inRange,
  metrics,
  presetRange,
  previousRange,
  revenueByDay,
  topItems,
} from "@/lib/analytics";
import type { DateRange, RangePreset } from "@/lib/analytics";
import { inr } from "@/lib/formatters";
import type { Booking, Order } from "@/types";

const PRESETS: { id: RangePreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "month", label: "This month" },
];

export function OverviewTab({
  bookings,
  orders,
}: {
  bookings: Booking[];
  orders: Order[];
}) {
  const [preset, setPreset] = useState<RangePreset>("today");
  const [custom, setCustom] = useState<DateRange>(() => presetRange("today"));
  const [compare, setCompare] = useState(false);
  const [foodSort, setFoodSort] = useState<"rev" | "qty">("rev");

  const range = preset === "custom" ? custom : presetRange(preset);
  const prevRange = previousRange(range);

  const rows = useMemo(() => bookings.filter((b) => inRange(b, range)), [bookings, range.from, range.to]);
  const prevRows = useMemo(
    () => bookings.filter((b) => inRange(b, prevRange)),
    [bookings, prevRange.from, prevRange.to],
  );

  const m = useMemo(() => metrics(rows), [rows]);
  const pm = useMemo(() => metrics(prevRows), [prevRows]);
  const points = useMemo(() => revenueByDay(rows, range), [rows, range.from, range.to]);
  const prevPoints = useMemo(
    () => (compare ? revenueByDay(prevRows, prevRange) : undefined),
    [compare, prevRows, prevRange.from, prevRange.to],
  );
  const heat = useMemo(() => heatmap(rows), [rows]);
  const gst = useMemo(() => gstSummary(rows), [rows]);

  const items = useMemo(() => {
    const list = topItems(orders, rows);
    return [...list]
      .sort((a, b) => (foodSort === "rev" ? b.rev - a.rev : b.qty - a.qty))
      .slice(0, 8);
  }, [orders, rows, foodSort]);

  const setRangeField = (field: "from" | "to", value: string) => {
    setPreset("custom");
    setCustom((c) => ({ ...(preset === "custom" ? c : range), [field]: value }));
  };

  return (
    <div className="section-gap">
      <div className="filters">
        {PRESETS.map((p) => (
          <Chip key={p.id} size="sm" active={preset === p.id} onClick={() => setPreset(p.id)}>
            {p.label}
          </Chip>
        ))}
        <input
          type="date"
          value={range.from}
          onChange={(e) => setRangeField("from", e.target.value)}
          aria-label="Range start"
        />
        <input
          type="date"
          value={range.to}
          onChange={(e) => setRangeField("to", e.target.value)}
          aria-label="Range end"
        />
        <Chip size="sm" active={compare} onClick={() => setCompare((v) => !v)}>
          Compare previous
        </Chip>
        <Link to={`/print?report=day&from=${range.from}&to=${range.to}`}>
          <Button size="sm" variant="ghost">
            Day closing
          </Button>
        </Link>
        <Link to={`/print?report=gst&from=${range.from}&to=${range.to}`}>
          <Button size="sm" variant="ghost">
            GST report
          </Button>
        </Link>
      </div>

      <KpiRow
        items={[
          { label: "Revenue", value: m.rev, money: true, delta: compare ? delta(m.rev, pm.rev) : null, sub: `${m.live.length} bookings` },
          { label: "Table", value: m.table, money: true, delta: compare ? delta(m.table, pm.table) : null },
          { label: "Food", value: m.food, money: true, delta: compare ? delta(m.food, pm.food) : null, sub: `${m.attach}% attach` },
          { label: "Hours sold", value: m.hrs, delta: compare ? delta(m.hrs, pm.hrs) : null },
          { label: "Avg booking", value: inr(m.avg), delta: compare ? delta(m.avg, pm.avg) : null },
          { label: "Cancelled", value: `${m.cancelRate}%`, sub: `${m.cancelled.length} of ${rows.length}` },
        ]}
      />

      <Card>
        <div className="panel-head">
          <div>
            <h3 className="panel-title" style={{ fontSize: 17 }}>
              Revenue by day
            </h3>
            <p className="panel-sub">
              {range.from} → {range.to}
              {compare ? ` · vs ${prevRange.from} → ${prevRange.to}` : ""}
            </p>
          </div>
        </div>
        <RevenueChart points={points} prev={prevPoints} />
      </Card>

      <div className="fac-grid">
        <Card>
          <div className="panel-head">
            <h3 className="panel-title" style={{ fontSize: 17 }}>
              Busiest hours
            </h3>
          </div>
          <Heatmap data={heat} />
        </Card>

        <Card>
          <div className="panel-head">
            <h3 className="panel-title" style={{ fontSize: 17 }}>
              Top items
            </h3>
            <div className="row gap-6">
              <Chip size="sm" active={foodSort === "rev"} onClick={() => setFoodSort("rev")}>
                By ₹
              </Chip>
              <Chip size="sm" active={foodSort === "qty"} onClick={() => setFoodSort("qty")}>
                By qty
              </Chip>
            </div>
          </div>
          {items.length === 0 ? (
            <p className="empty">No food sold in this range.</p>
          ) : (
            items.map((it) => (
              <div className="drow" key={it.name}>
                <span>{it.name}</span>
                <span className="num">
                  {foodSort === "rev" ? inr(it.rev) : `${it.qty} sold`}
                </span>
              </div>
            ))
          )}
        </Card>
      </div>

      <Card>
        <div className="panel-head">
          <h3 className="panel-title" style={{ fontSize: 17 }}>
            Tax position
          </h3>
        </div>
        <div className="kpis--grid-6">
          <div className="kpi">
            <div className="kpi__label">Food net</div>
            <div className="kpi__value">{inr(gst.foodNet)}</div>
          </div>
          <div className="kpi">
            <div className="kpi__label">CGST 2.5%</div>
            <div className="kpi__value">{inr(gst.cgst)}</div>
          </div>
          <div className="kpi">
            <div className="kpi__label">SGST 2.5%</div>
            <div className="kpi__value">{inr(gst.sgst)}</div>
          </div>
          <div className="kpi">
            <div className="kpi__label">Table net</div>
            <div className="kpi__value">{inr(gst.tableNet)}</div>
          </div>
          <div className="kpi">
            <div className="kpi__label">Gross</div>
            <div className="kpi__value">{inr(gst.gross)}</div>
          </div>
        </div>
      </Card>
    </div>
  );
}
