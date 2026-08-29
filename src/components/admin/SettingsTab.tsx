import { useEffect, useState } from "react";
import { Button, Card, SelectField, TextField, useToast } from "@/components/ui";
import { useVenueSettings } from "@/app/VenueSettingsProvider";
import { useTheme } from "@/hooks/useTheme";
import type { OpsSettings, PublicSettings } from "@/services/settings";
import type { ThemeId } from "@/themes";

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
  const { themes, themeId, setTheme, isUserChoice, resetToVenueDefault } = useTheme();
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
        <div className="panel-head">
          <div>
            <h3 className="panel-title" style={{ fontSize: 17 }}>
              Default theme
            </h3>
            <p className="panel-sub">
              What every visitor sees until they pick their own. Saved to{" "}
              <code>settings/public.defaultTheme</code>, which every visitor can read.
            </p>
          </div>
        </div>

        <div className="picks">
          {themes.map((t) => (
            <button
              key={t.id}
              className={`pick${pub.defaultTheme === t.id ? " is-on" : ""}`}
              onClick={() => setPub((p) => ({ ...p, defaultTheme: t.id as ThemeId }))}
              aria-pressed={pub.defaultTheme === t.id}
            >
              <span className="row gap-8">
                <span className="theme-switch__dots" aria-hidden="true">
                  {t.swatches.map((c) => (
                    <span key={c} className="theme-switch__dot" style={{ background: c }} />
                  ))}
                </span>
                {t.name}
              </span>
              <small>{t.description}</small>
            </button>
          ))}
        </div>

        <div className="row gap-8 wrapf" style={{ marginTop: 14 }}>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setTheme(pub.defaultTheme)}
            disabled={themeId === pub.defaultTheme}
          >
            Preview it here
          </Button>
          {isUserChoice && (
            <Button size="sm" variant="quiet" onClick={resetToVenueDefault}>
              Clear my override (currently {themeId})
            </Button>
          )}
        </div>
      </Card>

      <Card>
        <div className="panel-head">
          <div>
            <h3 className="panel-title" style={{ fontSize: 17 }}>
              WhatsApp notifications
            </h3>
            <p className="panel-sub">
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
            label="Sender ID (SMS)"
            value={draft.msgSender}
            onChange={(e) => set("msgSender", e.target.value)}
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
            checked={draft.notifyReceipt}
            onChange={(v) => set("notifyReceipt", v)}
          />
        </div>
      </Card>

      <Card>
        <div className="panel-head">
          <h3 className="panel-title" style={{ fontSize: 17 }}>
            Loyalty &amp; payments
          </h3>
        </div>
        <div className="form-grid cols-2">
          <TextField
            label="Paid visits per free hour"
            type="number"
            min={1}
            value={draft.loyaltyEvery}
            onChange={(e) => set("loyaltyEvery", Number(e.target.value) || 10)}
          />
          <TextField
            label="Brand name"
            value={pub.brandName}
            onChange={(e) => setPub((p) => ({ ...p, brandName: e.target.value }))}
          />
          <TextField
            label="Razorpay key"
            value={draft.razorpayKey}
            onChange={(e) => set("razorpayKey", e.target.value)}
          />
          <SelectField
            label="Razorpay mode"
            value={draft.razorpayMode}
            onChange={(e) => set("razorpayMode", e.target.value)}
          >
            <option value="off">Off</option>
            <option value="test">Test</option>
            <option value="live">Live</option>
          </SelectField>
        </div>
      </Card>

      <Button disabled={busy} onClick={() => void submit()}>
        {busy ? "Saving…" : "Save settings"}
      </Button>
    </div>
  );
}
