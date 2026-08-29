import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Card, Chip, DataTable, StatusBadge, useToast } from "@/components/ui";
import type { Column } from "@/components/ui";
import { NewBookingModal } from "./NewBookingModal";
import { setBookingStatus } from "@/lib/bookings";
import { dateLabel, fmtH, inr, todayStr } from "@/lib/formatters";
import { isActive } from "@/lib/analytics";
import type { Booking, RateRule, Resource } from "@/types";

type Filter = "today" | "upcoming" | "all" | "cancelled";

export function BookingsTab({
  bookings,
  resources,
  rateRules,
}: {
  bookings: Booking[];
  resources: Resource[];
  rateRules: RateRule[];
}) {
  const { toast, error: toastError } = useToast();
  const [filter, setFilter] = useState<Filter>("today");
  const [search, setSearch] = useState("");
  const [newOpen, setNewOpen] = useState(false);

  const rows = useMemo(() => {
    const t = todayStr();
    let list = bookings;
    if (filter === "today") list = list.filter((b) => b.date === t);
    else if (filter === "upcoming") list = list.filter((b) => b.date >= t && isActive(b));
    else if (filter === "cancelled") list = list.filter((b) => !isActive(b));

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((b) =>
        [b.name, b.phone, b.code, b.table].some((v) => String(v ?? "").toLowerCase().includes(q)),
      );
    }
    return [...list].sort((a, b) =>
      a.date === b.date ? a.startH - b.startH : a.date < b.date ? 1 : -1,
    );
  }, [bookings, filter, search]);

  const update = useCallback(
    async (b: Booking, status: Booking["status"]) => {
      try {
        await setBookingStatus(b.id, status);
        toast(`${b.code || "Booking"} marked ${status}.`, "ok");
      } catch (e) {
        toastError(e);
      }
    },
    [toast, toastError],
  );

  const columns: Column<Booking>[] = [
    {
      key: "when",
      header: "When",
      sortBy: (b) => `${b.date}${String(b.startH).padStart(4, "0")}`,
      render: (b) => (
        <>
          <b>{dateLabel(b.date)}</b>
          <div className="drow__meta">
            {fmtH(b.startH)}–{fmtH(b.startH + b.hours)}
          </div>
        </>
      ),
    },
    { key: "table", header: "Table", sortBy: (b) => b.table, render: (b) => b.table },
    {
      key: "guest",
      header: "Guest",
      sortBy: (b) => b.name ?? "",
      render: (b) => (
        <>
          {b.name}
          <div className="drow__meta">
            {b.phone}
            {b.guests ? ` · ${b.guests} guests` : ""}
          </div>
        </>
      ),
    },
    { key: "code", header: "Code", sortBy: (b) => b.code ?? "", render: (b) => <span className="num">{b.code}</span> },
    { key: "total", header: "Total", numeric: true, sortBy: (b) => b.total ?? 0, render: (b) => inr(b.total) },
    { key: "status", header: "Status", render: (b) => <StatusBadge status={b.status} /> },
    {
      key: "actions",
      header: "",
      render: (b) => (
        <div className="row gap-6">
          <Link to={`/print?booking=${encodeURIComponent(b.id)}`} onClick={(e) => e.stopPropagation()}>
            <Button size="xs" variant="quiet">
              Receipt
            </Button>
          </Link>
          {b.status === "confirmed" && (
            <>
              <Button size="xs" variant="quiet" onClick={() => void update(b, "completed")}>
                Done
              </Button>
              <Button size="xs" variant="quiet" onClick={() => void update(b, "noshow")}>
                No-show
              </Button>
              <Button size="xs" variant="ghost" onClick={() => void update(b, "cancelled")}>
                Cancel
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="section-gap">
      <div className="filters">
        {(["today", "upcoming", "all", "cancelled"] as Filter[]).map((f) => (
          <Chip key={f} size="sm" active={filter === f} onClick={() => setFilter(f)}>
            {f[0]!.toUpperCase() + f.slice(1)}
          </Chip>
        ))}
        <input
          placeholder="Search name, phone or code"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search bookings"
        />
        <Button size="sm" onClick={() => setNewOpen(true)}>
          New booking
        </Button>
      </div>

      <Card flush>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(b) => b.id}
          empty="No bookings match this filter."
        />
      </Card>

      <NewBookingModal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        resources={resources}
        rateRules={rateRules}
      />
    </div>
  );
}
