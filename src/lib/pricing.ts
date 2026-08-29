import { FALLBACK_RATE_RULES } from "./constants";
import type { RateRule, Resource } from "@/types";

export interface Charge {
  amt: number;
  disc: number;
  labels: string[];
}

function ruleApplies(rule: RateRule, resource: Resource, date: string, hour: number): boolean {
  if (!rule || rule.active === false) return false;
  const wd = new Date(date + "T12:00").getDay();
  const days = rule.days || [0, 1, 2, 3, 4, 5, 6];
  if (!days.includes(wd)) return false;
  if (hour < (rule.fromH ?? 0) || hour >= (rule.toH ?? 24)) return false;
  const scope = rule.scope || "all";
  return scope === "all" || scope === resource.id || scope === resource.type;
}

/**
 * Table charge for a booking window, with rate rules applied per half-hour slot.
 * Rules do not stack — the best discount wins for each slot.
 */
export function tableCharge(
  date: string,
  startH: number | null,
  hours: number,
  resource: Resource | null,
  rateRules?: RateRule[],
): Charge {
  const rate = Number(resource?.rate) || 0;
  if (startH === null || startH === undefined || !resource) {
    return { amt: rate * hours, disc: 0, labels: [] };
  }
  const rules = (rateRules ?? FALLBACK_RATE_RULES).filter((r) => r.active !== false);
  let disc = 0;
  const labels = new Set<string>();

  for (let k = 0; k < hours * 2; k++) {
    const h = startH + k * 0.5;
    let slotDisc = 0;
    for (const rule of rules) {
      if (!ruleApplies(rule, resource, date, h)) continue;
      if (rule.kind === "percent") {
        slotDisc = Math.max(slotDisc, (rate / 2) * ((rule.value || 0) / 100));
      } else if (rule.kind === "flat") {
        slotDisc = Math.max(slotDisc, Math.min(rate / 2, rule.value || 0));
      } else {
        continue;
      }
      if (rule.label) labels.add(rule.label);
    }
    disc += slotDisc;
  }
  disc = Math.round(disc);
  return { amt: rate * hours - disc, disc, labels: [...labels] };
}
