import { useTheme } from "@/hooks/useTheme";
import { KPI } from "@/components/ui";
import type { KPIProps } from "@/components/ui/KPI";

/** grid-6 · bento-4 · strip-scroll. Bento promotes the first tile to hero size. */
export function KpiRow({ items }: { items: KPIProps[] }) {
  const { theme } = useTheme();
  const variant = theme.layout.adminKPI;
  const shown = variant === "bento-4" ? items.slice(0, 4) : items;

  return (
    <div className={`kpis--${variant}`}>
      {shown.map((k, i) => (
        <KPI key={k.label} {...k} large={variant === "bento-4" && i === 0} />
      ))}
    </div>
  );
}
