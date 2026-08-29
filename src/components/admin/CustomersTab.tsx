import { useMemo, useState } from "react";
import { Button, Card, Chip, DataTable, Modal, useToast } from "@/components/ui";
import type { Column } from "@/components/ui";
import { redeemLoyaltyCredit, setCustomerFields } from "@/lib/customers";
import { inr } from "@/lib/formatters";
import type { Customer } from "@/types";

type Sort = "recency" | "spend" | "visits";

export function CustomersTab({ customers }: { customers: Customer[] }) {
  const { toast, error: toastError } = useToast();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("spend");
  const [bannedOnly, setBannedOnly] = useState(false);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    let list = customers;
    if (bannedOnly) list = list.filter((c) => c.banned);
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((c) =>
        [c.name, c.email, c.phone].some((v) => String(v ?? "").toLowerCase().includes(q)),
      );
    }
    return [...list].sort((a, b) =>
      sort === "spend"
        ? (b.totalSpend || 0) - (a.totalSpend || 0)
        : sort === "visits"
          ? (b.visits || 0) - (a.visits || 0)
          : String(b.lastSeen ?? "").localeCompare(String(a.lastSeen ?? "")),
    );
  }, [customers, search, sort, bannedOnly]);

  const open = (c: Customer) => {
    setSelected(c);
    setNotes(c.notes || "");
  };

  const save = async (patch: Partial<Customer>) => {
    if (!selected) return;
    setBusy(true);
    try {
      await setCustomerFields(selected.id, patch);
      setSelected({ ...selected, ...patch });
      toast("Saved.", "ok");
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };

  const redeem = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const left = await redeemLoyaltyCredit(selected.id);
      setSelected({ ...selected, loyaltyCredits: left });
      toast(`Redeemed — ${left} credit${left === 1 ? "" : "s"} left.`, "ok");
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<Customer>[] = [
    {
      key: "name",
      header: "Customer",
      sortBy: (c) => c.name ?? "",
      render: (c) => (
        <>
          <b>{c.name || "Guest"}</b>
          {c.banned && <span className="status status--bad" style={{ marginLeft: 8 }}>BANNED</span>}
          <div className="drow__meta">{c.phone || c.email}</div>
        </>
      ),
    },
    { key: "visits", header: "Visits", numeric: true, sortBy: (c) => c.visits ?? 0, render: (c) => c.visits ?? 0 },
    { key: "hours", header: "Hours", numeric: true, sortBy: (c) => c.totalHours ?? 0, render: (c) => c.totalHours ?? 0 },
    { key: "spend", header: "Spend", numeric: true, sortBy: (c) => c.totalSpend ?? 0, render: (c) => inr(c.totalSpend) },
    { key: "food", header: "Food", numeric: true, sortBy: (c) => c.foodSpend ?? 0, render: (c) => inr(c.foodSpend) },
    { key: "credits", header: "Credits", numeric: true, sortBy: (c) => c.loyaltyCredits ?? 0, render: (c) => c.loyaltyCredits ?? 0 },
  ];

  return (
    <div className="section-gap">
      <div className="filters">
        <input
          placeholder="Search name, phone or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search customers"
        />
        <Chip size="sm" active={sort === "spend"} onClick={() => setSort("spend")}>
          Top spend
        </Chip>
        <Chip size="sm" active={sort === "visits"} onClick={() => setSort("visits")}>
          Most visits
        </Chip>
        <Chip size="sm" active={sort === "recency"} onClick={() => setSort("recency")}>
          Recent
        </Chip>
        <Chip size="sm" active={bannedOnly} onClick={() => setBannedOnly((v) => !v)}>
          Banned only
        </Chip>
      </div>

      <Card flush>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(c) => c.id}
          onRowClick={open}
          empty="No customers yet."
        />
      </Card>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name || "Customer"}>
        {selected && (
          <>
            <p className="muted" style={{ fontSize: 13 }}>
              {selected.email} · {selected.phone}
            </p>
            <div className="kpis--grid-6" style={{ marginTop: 14 }}>
              <div className="kpi">
                <div className="kpi__label">Visits</div>
                <div className="kpi__value">{selected.visits ?? 0}</div>
              </div>
              <div className="kpi">
                <div className="kpi__label">Spend</div>
                <div className="kpi__value">{inr(selected.totalSpend)}</div>
              </div>
              <div className="kpi">
                <div className="kpi__label">Credits</div>
                <div className="kpi__value">{selected.loyaltyCredits ?? 0}</div>
              </div>
            </div>

            <p className="drow__meta" style={{ marginTop: 12 }}>
              Favourite: {selected.favouriteItem || "—"} · Usual table:{" "}
              {selected.favouriteResourceId || "—"}
            </p>

            <label className="field__label" style={{ marginTop: 16 }}>
              Staff notes
            </label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />

            <div className="row gap-8 wrapf" style={{ marginTop: 14 }}>
              <Button size="sm" disabled={busy} onClick={() => void save({ notes })}>
                Save notes
              </Button>
              <Button
                size="sm"
                variant="quiet"
                disabled={busy || (selected.loyaltyCredits ?? 0) < 1}
                onClick={() => void redeem()}
              >
                Redeem free hour
              </Button>
              <Button
                size="sm"
                variant={selected.banned ? "quiet" : "danger"}
                disabled={busy}
                onClick={() => void save({ banned: !selected.banned })}
              >
                {selected.banned ? "Unban" : "Ban from online booking"}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
