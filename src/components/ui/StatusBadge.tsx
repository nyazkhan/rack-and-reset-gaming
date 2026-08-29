export type StatusTone = "ok" | "warn" | "bad" | "neutral" | "accent";

const TONES: Record<string, StatusTone> = {
  confirmed: "ok",
  completed: "ok",
  ready: "accent",
  served: "ok",
  preparing: "warn",
  placed: "neutral",
  pending: "neutral",
  cancelled: "bad",
  noshow: "bad",
  active: "ok",
  inactive: "neutral",
  maintenance: "warn",
};

export const toneFor = (status: string): StatusTone => TONES[status] ?? "neutral";

export function StatusBadge({
  status,
  tone,
  label,
}: {
  status?: string;
  tone?: StatusTone;
  label?: string;
}) {
  const t = tone ?? toneFor(status ?? "");
  return <span className={`status status--${t}`}>{label ?? status ?? ""}</span>;
}
