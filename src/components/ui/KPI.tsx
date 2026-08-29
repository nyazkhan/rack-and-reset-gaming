import { inr } from "@/lib/formatters";

export interface KPIProps {
  label: string;
  value: string | number;
  /** Percentage change vs the comparison period. */
  delta?: number | null;
  sub?: string;
  money?: boolean;
  large?: boolean;
}

export function KPI({ label, value, delta, sub, money, large }: KPIProps) {
  const shown = money && typeof value === "number" ? inr(value) : value;
  const dir = delta == null ? "flat" : delta > 0.5 ? "up" : delta < -0.5 ? "down" : "flat";
  const arrow = dir === "up" ? "▲" : dir === "down" ? "▼" : "–";

  return (
    <div className={`kpi${large ? " kpi--large" : ""}`}>
      <div className="kpi__label">{label}</div>
      <div className="kpi__value">{shown}</div>
      {(delta != null || sub) && (
        <div className="kpi__foot">
          {delta != null && (
            <span className={`kpi__delta ${dir}`}>
              {arrow} {Math.abs(delta).toFixed(0)}%
            </span>
          )}
          {sub && <span className="kpi__sub">{sub}</span>}
        </div>
      )}
    </div>
  );
}
