import { useEffect, useState } from "react";
import { Button, Card, TextField, useToast } from "@/components/ui";
import { useVenueSettings } from "@/app/VenueSettingsProvider";
import type { OpsSettings, PublicSettings } from "@/services/settings";

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="drow" style={{ cursor: "pointer" }}>
      <span className="drow__main">
        <b>{label}</b>
        {hint && <span className="drow__meta">{hint}</span>}
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function SettingsTab() {
  const { settings, publicSettings, saveOps, savePublic } = useVenueSettings();
  const { toast, error: toastError } = useToast();
  const [draft, setDraft] = useState<OpsSettings>(settings);
  const [pub, setPub] = useState<PublicSettings>(publicSettings);
  const [busy, setBusy] = useState(false);

  useEffect(() => setDraft(settings), [settings]);
  useEffect(() => setPub(publicSettings), [publicSettings]);

  const set = <K extends keyof OpsSettings>(k: K, v: OpsSettings[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  const submit = async () => {
    setBusy(true);
    try {
      await savePublic(pub);
      await saveOps(draft);
      toast(
        draft.waEnabled
          ? "Saved. Deploy Functions and set MSG91_AUTHKEY before messages send."
          : "Saved. WhatsApp stays off until you enable it and deploy Cloud Functions.",
        "ok",
      );
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="section-gap">
      <Card>
        <div className="card__head">
          <div>
            <h3 className="card__title">
              WhatsApp notifications
            </h3>
            <p className="card__sub">
              MSG91 template IDs. The authkey lives as a server secret and never reaches this page.
            </p>
          </div>
        </div>

        <Toggle
          label="WhatsApp enabled"
          hint="Master switch — Cloud Functions send nothing while this is off."
          checked={draft.waEnabled}
          onChange={(v) => set("waEnabled", v)}
        />

        <div className="form-grid cols-2" style={{ marginTop: 14 }}>
          <TextField
            label="Integrated number"
            value={draft.waNumber}
            onChange={(e) => set("waNumber", e.target.value)}
          />
          <TextField
            label="Namespace"
            value={draft.waNamespace}
            onChange={(e) => set("waNamespace", e.target.value)}
          />
          <TextField
            label="Language"
            value={draft.waLanguage}
            onChange={(e) => set("waLanguage", e.target.value)}
          />
          <TextField
            label="Booking confirm template"
            value={draft.waTemplateBookingConfirm}
            onChange={(e) => set("waTemplateBookingConfirm", e.target.value)}
          />
          <TextField
            label="Reminder template"
            value={draft.waTemplateReminder}
            onChange={(e) => set("waTemplateReminder", e.target.value)}
          />
          <TextField
            label="Order ready template"
            value={draft.waTemplateOrderReady}
            onChange={(e) => set("waTemplateOrderReady", e.target.value)}
          />
          <TextField
            label="Receipt template"
            hint="Body: {{1}} name, {{2}} total, {{3}} table, {{4}} bill link"
            value={draft.waTemplateReceipt}
            onChange={(e) => set("waTemplateReceipt", e.target.value)}
          />
          <TextField
            label="Bill link expires after (days)"
            type="number"
            value={String(draft.receiptLinkDays)}
            onChange={(e) => set("receiptLinkDays", Number(e.target.value) || 7)}
          />
          <TextField
            label="Bill link opens allowed"
            hint="0 = unlimited until it expires. Set 1 for a single-use link."
            type="number"
            value={String(draft.receiptMaxViews)}
            onChange={(e) => set("receiptMaxViews", Number(e.target.value) || 0)}
          />
        </div>

        <div style={{ marginTop: 10 }}>
          <Toggle
            label="Booking confirmations"
            checked={draft.notifyConfirm}
            onChange={(v) => set("notifyConfirm", v)}
          />
          <Toggle
            label="Booking reminders"
            hint="Sent about an hour before the slot starts."
            checked={draft.notifyRemind}
            onChange={(v) => set("notifyRemind", v)}
          />
          <Toggle
            label="Order ready alerts"
            checked={draft.notifyReady}
            onChange={(v) => set("notifyReady", v)}
          />
          <Toggle
            label="Receipts"
            hint="WhatsApps the bill and a link to it when a tab is settled."
            checked={draft.notifyReceipt}
            onChange={(v) => set("notifyReceipt", v)}
          />
        </div>
      </Card>

      <Card>
        <div className="card__head">
          <h3 className="card__title">
            Loyalty &amp; payments
          </h3>
        </div>
        <div className="form-grid cols-2">
          <TextField
            label="Brand name"
            value={pub.brandName}
            onChange={(e) => setPub((p) => ({ ...p, brandName: e.target.value }))}
          />
        </div>
      </Card>

      <Button disabled={busy} onClick={() => void submit()}>
        {busy ? "Saving…" : "Save settings"}
      </Button>
    </div>
  );
}
