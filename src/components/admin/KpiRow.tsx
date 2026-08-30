import { KPI } from "@/components/ui";
import type { KPIProps } from "@/components/ui/KPI";

/** Responsive stat grid. Pass `tint` on an item for a soft coloured tile. */
export function KpiRow({ items, cols = 4 }: { items: KPIProps[]; cols?: 3 | 4 | 6 }) {
  return (
    <div className={`kpis kpis--${cols}`}>
      {items.map((k) => (
        <KPI key={k.label} {...k} />
      ))}
    </div>
  );
}
