import { inr } from "@/lib/formatters";
import type { DayPoint } from "@/lib/analytics";

/**
 * Hand-rolled SVG bars — no chart dependency, and it inherits theme tokens.
 * `prev` overlays the comparison period behind the current one.
 */
export function RevenueChart({
  points,
  prev,
  height = 180,
}: {
  points: DayPoint[];
  prev?: DayPoint[];
  height?: number;
}) {
  if (!points.length) return <p className="empty">No data in this range.</p>;

  const W = 720;
  const padB = 22;
  const padL = 44;
  const max = Math.max(1, ...points.map((p) => p.rev), ...(prev ?? []).map((p) => p.rev));
  const innerW = W - padL - 8;
  const innerH = height - padB - 10;
  const slot = innerW / points.length;
  // Cap the width so a single-day range does not render as one huge slab.
  const barW = Math.min(48, Math.max(2, slot * (prev ? 0.36 : 0.62)));

  const y = (v: number) => 10 + innerH - (v / max) * innerH;
  const ticks = [0, max / 2, max];

  // Keep the axis readable at any range length.
  const labelEvery = Math.ceil(points.length / 12);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Revenue by day">
      {ticks.map((t) => (
        <g key={t}>
          <line className="grid" x1={padL} x2={W - 8} y1={y(t)} y2={y(t)} opacity={0.5} />
          <text x={padL - 6} y={y(t) + 3} textAnchor="end">
            {Math.round(t / 1000)}k
          </text>
        </g>
      ))}

      {points.map((p, i) => {
        const x = padL + i * slot + (slot - (prev ? barW * 2 + 2 : barW)) / 2;
        const prevPoint = prev?.[i];
        return (
          <g key={p.date}>
            {prevPoint && (
              <rect
                className="bar bar--prev"
                x={x}
                y={y(prevPoint.rev)}
                width={barW}
                height={Math.max(0, 10 + innerH - y(prevPoint.rev))}
                rx={2}
              >
                <title>
                  Previous {prevPoint.date}: {inr(prevPoint.rev)}
                </title>
              </rect>
            )}
            <rect
              className="bar"
              x={prevPoint ? x + barW + 2 : x}
              y={y(p.rev)}
              width={barW}
              height={Math.max(0, 10 + innerH - y(p.rev))}
              rx={2}
            >
              <title>
                {p.date}: {inr(p.rev)} · {p.bookings} bookings
              </title>
            </rect>
            {i % labelEvery === 0 && (
              <text x={padL + i * slot + slot / 2} y={height - 6} textAnchor="middle">
                {p.date.slice(8)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
