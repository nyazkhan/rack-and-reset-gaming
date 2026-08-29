import { useCallback, useEffect, useState } from "react";
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { Button, Card, Modal, SelectField, StatusBadge, TextField, useToast } from "@/components/ui";
import { db } from "@/services/firebase";
import { importFallbackRateRules, importFallbackResources } from "@/lib/resources";
import { RESOURCE_TYPES } from "@/lib/constants";
import { fmtH, inr } from "@/lib/formatters";
import type { RateRule, Resource, ResourceType } from "@/types";

const BLANK: Resource = {
  id: "",
  name: "",
  type: "pool",
  rate: 200,
  meta: "",
  cta: "Book this table",
  minGuests: null,
  maxGuests: null,
  minHours: 1,
  maxHours: 4,
  sort: 100,
  status: "active",
  photoUrl: null,
};

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `resource-${Date.now()}`;

export function ResourcesTab({
  resources,
  rateRules,
  onChanged,
}: {
  resources: Resource[];
  rateRules: RateRule[];
  onChanged: () => void;
}) {
  const { toast, error: toastError } = useToast();
  const [editing, setEditing] = useState<Resource | null>(null);
  const [draft, setDraft] = useState<Resource>(BLANK);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (editing) setDraft(editing);
  }, [editing]);

  const save = useCallback(async () => {
    if (!draft.name.trim()) {
      toast("Give the table a name.", "error");
      return;
    }
    setBusy(true);
    try {
      const id = draft.id || slug(draft.name);
      const { id: _drop, ...body } = draft;
      await setDoc(doc(db(), "resources", id), { ...body, updatedAt: serverTimestamp() }, { merge: true });
      toast(`${draft.name} saved.`, "ok");
      setEditing(null);
      onChanged();
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  }, [draft, toast, toastError, onChanged]);

  const remove = useCallback(
    async (r: Resource) => {
      setBusy(true);
      try {
        await deleteDoc(doc(db(), "resources", r.id));
        toast(`${r.name} deleted.`, "ok");
        setEditing(null);
        onChanged();
      } catch (e) {
        toastError(e);
      } finally {
        setBusy(false);
      }
    },
    [toast, toastError, onChanged],
  );

  const seed = useCallback(async () => {
    setBusy(true);
    try {
      const n = await importFallbackResources();
      await importFallbackRateRules();
      toast(`Seeded ${n} resources.`, "ok");
      onChanged();
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  }, [toast, toastError, onChanged]);

  const set = <K extends keyof Resource>(k: K, v: Resource[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  return (
    <div className="section-gap">
      <div className="filters">
        <Button size="sm" onClick={() => setEditing({ ...BLANK })}>
          Add table or station
        </Button>
        {resources.length === 0 && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void seed()}>
            Seed default resources
          </Button>
        )}
      </div>

      <Card>
        <h3 className="panel-title" style={{ fontSize: 17, marginBottom: 12 }}>
          Tables &amp; stations
        </h3>
        {resources.length === 0 ? (
          <p className="empty">No resources yet — seed the defaults or add one.</p>
        ) : (
          resources.map((r) => (
            <div className="drow" key={r.id}>
              <div className="drow__main">
                <b>{r.name}</b>
                <div className="drow__meta">
                  {r.type} · {inr(r.rate)}/hr · {r.minHours}–{r.maxHours}h
                  {r.minGuests ? ` · ${r.minGuests}–${r.maxGuests} guests` : ""}
                </div>
              </div>
              <div className="row gap-8">
                <StatusBadge status={r.status} />
                <Button size="xs" variant="quiet" onClick={() => setEditing(r)}>
                  Edit
                </Button>
              </div>
            </div>
          ))
        )}
      </Card>

      <Card>
        <h3 className="panel-title" style={{ fontSize: 17, marginBottom: 12 }}>
          Rate rules
        </h3>
        {rateRules.length === 0 ? (
          <p className="empty">No rate rules — full price applies at every hour.</p>
        ) : (
          rateRules.map((r) => (
            <div className="drow" key={r.id}>
              <div className="drow__main">
                <b>{r.label || r.id}</b>
                <div className="drow__meta">
                  {r.scope === "all" ? "All resources" : r.scope} · {fmtH(r.fromH)}–{fmtH(r.toH)} ·{" "}
                  {r.kind === "percent" ? `${r.value}% off` : `${inr(r.value)} off/hr`}
                </div>
              </div>
              <StatusBadge status={r.active === false ? "inactive" : "active"} />
            </div>
          ))
        )}
        <p className="field__hint">
          Rules apply per half-hour slot and never stack — the best discount wins.
        </p>
      </Card>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit resource" : "New resource"}
        wide
      >
        <div className="form-grid cols-2">
          <TextField label="Name" value={draft.name} onChange={(e) => set("name", e.target.value)} />
          <SelectField
            label="Type"
            value={draft.type}
            onChange={(e) => set("type", e.target.value as ResourceType)}
          >
            {RESOURCE_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Rate ₹/hr"
            type="number"
            min={0}
            value={draft.rate}
            onChange={(e) => set("rate", Number(e.target.value))}
          />
          <TextField
            label="Sort order"
            type="number"
            value={draft.sort}
            onChange={(e) => set("sort", Number(e.target.value))}
          />
          <TextField
            label="Min hours"
            type="number"
            min={1}
            value={draft.minHours}
            onChange={(e) => set("minHours", Number(e.target.value))}
          />
          <TextField
            label="Max hours"
            type="number"
            min={1}
            value={draft.maxHours}
            onChange={(e) => set("maxHours", Number(e.target.value))}
          />
          <TextField
            label="Min guests (lounge)"
            type="number"
            value={draft.minGuests ?? ""}
            onChange={(e) => set("minGuests", e.target.value === "" ? null : Number(e.target.value))}
          />
          <TextField
            label="Max guests (lounge)"
            type="number"
            value={draft.maxGuests ?? ""}
            onChange={(e) => set("maxGuests", e.target.value === "" ? null : Number(e.target.value))}
          />
          <TextField label="Sub-label" value={draft.meta} onChange={(e) => set("meta", e.target.value)} />
          <TextField label="Button text" value={draft.cta} onChange={(e) => set("cta", e.target.value)} />
          <SelectField
            label="Status"
            value={draft.status}
            onChange={(e) => set("status", e.target.value as Resource["status"])}
          >
            <option value="active">Active — bookable</option>
            <option value="maintenance">Maintenance — hidden</option>
            <option value="inactive">Inactive — hidden</option>
          </SelectField>
        </div>

        <div className="row gap-8" style={{ marginTop: 18 }}>
          <Button disabled={busy} onClick={() => void save()}>
            {busy ? "Saving…" : "Save"}
          </Button>
          {editing?.id && (
            <Button variant="danger" disabled={busy} onClick={() => void remove(editing)}>
              Delete
            </Button>
          )}
        </div>
      </Modal>
    </div>
  );
}
