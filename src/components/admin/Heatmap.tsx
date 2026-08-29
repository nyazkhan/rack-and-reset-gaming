import { Fragment } from "react";
import { fmtH } from "@/lib/formatters";
import type { heatmap } from "@/lib/analytics";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Weekday × hour occupancy. Hour columns run 10 am to 1 am. */
export function Heatmap({ data }: { data: ReturnType<typeof heatmap> }) {
  const { grid, max } = data;
  return (
    <div className="heat" role="img" aria-label="Bookings by weekday and hour">
      <span />
      {Array.from({ length: 16 }, (_, i) => (
        <span key={i} className="heat__label" style={{ justifyContent: "center" }}>
          {i % 3 === 0 ? fmtH(10 + i).replace(":00", "") : ""}
        </span>
      ))}
      {grid.map((row, d) => (
        <Fragment key={d}>
          <span className="heat__label">{DAYS[d]}</span>
          {row.map((v, h) => (
            <span
              key={`${d}-${h}`}
              className="heat__cell"
              title={`${DAYS[d]} ${fmtH(10 + h)} · ${v} booking${v === 1 ? "" : "s"}`}
              style={
                v > 0
                  ? {
                      background: `color-mix(in srgb, var(--primary) ${Math.round((v / (max || 1)) * 88) + 12}%, transparent)`,
                    }
                  : undefined
              }
            />
          ))}
        </Fragment>
      ))}
    </div>
  );
}
