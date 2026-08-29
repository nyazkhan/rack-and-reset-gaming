import { useCallback, useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { Button, Card, EmptyState, SelectField, TextField, useToast } from "@/components/ui";
import { db, isDemo } from "@/services/firebase";
import { MENU_CATEGORIES } from "@/lib/constants";
import { MENU_SEED } from "@/lib/menuSeed";
import { demoMenu } from "@/lib/demoData";
import { stationForItem } from "@/lib/orders";
import type { MenuDoc, Station } from "@/types";

export function MenuTab() {
  const { toast, error: toastError } = useToast();
  const [items, setItems] = useState<MenuDoc[]>(() => (isDemo() ? demoMenu() : []));
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: "", cat: "appetizers", pv: "", pc: "" });

  useEffect(() => {
    if (isDemo()) return;
    return onSnapshot(
      collection(db(), "menu"),
      (snap) =>
        setItems(
          snap.docs
            .map((d) => ({ id: d.id, ...d.data() }) as MenuDoc)
            .sort(
              (a, b) =>
                String(a.cat).localeCompare(String(b.cat)) ||
                String(a.name).localeCompare(String(b.name)),
            ),
        ),
      (e) => toastError(e),
    );
  }, [toastError]);

  const patch = useCallback(
    async (id: string, body: Partial<MenuDoc>) => {
      try {
        await updateDoc(doc(db(), "menu", id), body);
      } catch (e) {
        toastError(e);
      }
    },
    [toastError],
  );

  const add = useCallback(async () => {
    if (!draft.name.trim()) {
      toast("Give the item a name.", "error");
      return;
    }
    setBusy(true);
    try {
      await addDoc(collection(db(), "menu"), {
        name: draft.name.trim(),
        cat: draft.cat,
        pv: draft.pv === "" ? null : Number(draft.pv),
        pc: draft.pc === "" ? null : Number(draft.pc),
        egg: false,
        available: true,
        station: stationForItem(draft.cat),
      });
      setDraft({ name: "", cat: draft.cat, pv: "", pc: "" });
      setAdding(false);
      toast("Item added.", "ok");
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  }, [draft, toast, toastError]);

  const seed = useCallback(async () => {
    setBusy(true);
    try {
      for (const m of MENU_SEED) {
        await addDoc(collection(db(), "menu"), {
          name: m.n,
          cat: m.c,
          pv: m.pv ?? null,
          pc: m.pc ?? null,
          egg: !!m.egg,
          available: true,
          station: stationForItem(String(m.c)) as Station,
        });
      }
      toast(`Seeded ${MENU_SEED.length} items.`, "ok");
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  }, [toast, toastError]);

  const remove = useCallback(
    async (m: MenuDoc) => {
      try {
        await deleteDoc(doc(db(), "menu", m.id));
        toast(`${m.name} removed.`, "ok");
      } catch (e) {
        toastError(e);
      }
    },
    [toast, toastError],
  );

  return (
    <div className="section-gap">
      <div className="filters">
        <Button size="sm" onClick={() => setAdding((v) => !v)}>
          {adding ? "Cancel" : "Add item"}
        </Button>
        {items.length === 0 && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void seed()}>
            Seed Bowlman menu ({MENU_SEED.length} items)
          </Button>
        )}
      </div>

      {adding && (
        <Card>
          <div className="form-grid cols-2">
            <TextField
              label="Name"
              value={draft.name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            />
            <SelectField
              label="Category"
              value={draft.cat}
              onChange={(e) => setDraft((d) => ({ ...d, cat: e.target.value }))}
            >
              {MENU_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </SelectField>
            <TextField
              label="Veg price ₹"
              type="number"
              value={draft.pv}
              onChange={(e) => setDraft((d) => ({ ...d, pv: e.target.value }))}
            />
            <TextField
              label="Chicken price ₹"
              type="number"
              value={draft.pc}
              onChange={(e) => setDraft((d) => ({ ...d, pc: e.target.value }))}
            />
          </div>
          <Button style={{ marginTop: 14 }} disabled={busy} onClick={() => void add()}>
            Add to menu
          </Button>
        </Card>
      )}

      <Card>
        {items.length === 0 ? (
          <EmptyState message="Menu collection is empty — seed it above." />
        ) : (
          items.map((m) => (
            <div className="mrow" key={m.id}>
              <div>
                <b>{m.name}</b>
                <div className="cat">{m.cat}</div>
              </div>
              <input
                type="number"
                min={0}
                placeholder="veg ₹"
                defaultValue={m.pv ?? ""}
                aria-label={`Veg price for ${m.name}`}
                onBlur={(e) =>
                  void patch(m.id, { pv: e.target.value === "" ? null : Number(e.target.value) })
                }
              />
              <input
                type="number"
                min={0}
                placeholder="chk ₹"
                defaultValue={m.pc ?? ""}
                aria-label={`Chicken price for ${m.name}`}
                onBlur={(e) =>
                  void patch(m.id, { pc: e.target.value === "" ? null : Number(e.target.value) })
                }
              />
              <div className="row gap-6">
                <button
                  className={`tgl${m.available !== false ? " is-on" : ""}`}
                  aria-label={`${m.available === false ? "Restore" : "86"} ${m.name}`}
                  aria-pressed={m.available !== false}
                  onClick={() => void patch(m.id, { available: m.available === false })}
                />
                <Button size="xs" variant="ghost" onClick={() => void remove(m)}>
                  ×
                </Button>
              </div>
            </div>
          ))
        )}
      </Card>
      <p className="field__hint">
        Turning an item off 86s it — it disappears from the public menu immediately and shows as
        off on the kitchen board.
      </p>
    </div>
  );
}
