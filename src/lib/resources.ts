import { collection, doc, getDocs, serverTimestamp, setDoc } from "firebase/firestore";
import { db, enterDemoMode, isDemo } from "@/services/firebase";
import { FALLBACK_RATE_RULES, FALLBACK_RESOURCES } from "./constants";
import type { RateRule, Resource, ResourceStatus, ResourceType } from "@/types";

/** Legacy docs used "ps"/"atmosphere"; the app speaks "console"/"lounge". */
function coerceType(t: unknown): ResourceType {
  if (t === "ps") return "console";
  if (t === "atmosphere") return "lounge";
  if (t === "snooker" || t === "pool" || t === "console" || t === "lounge") return t;
  return "pool";
}

const STATUSES: ResourceStatus[] = ["active", "inactive", "maintenance"];

/**
 * Older records carry statuses this app never defined — "archived" among them.
 * They must land on a value the editor can actually show, or the dropdown falls
 * back to displaying "Active" while the stored value stays hidden, and saving
 * appears to do nothing. Anything unrecognised means "not bookable".
 */
function coerceStatus(v: unknown): ResourceStatus {
  const s = String(v ?? "").toLowerCase() as ResourceStatus;
  if (STATUSES.includes(s)) return s;
  return v ? "inactive" : "active";
}

export function normalizeResource(id: string, data: Record<string, unknown> = {}): Resource {
  const d = data as Partial<Resource> & Record<string, unknown>;
  return {
    id: id || String(d.id ?? ""),
    name: (d.name as string) || "Untitled",
    type: coerceType(d.type),
    rate: Number(d.rate) || 0,
    meta: (d.meta as string) || "",
    cta: (d.cta as string) || "Book",
    minGuests: d.minGuests ?? null,
    maxGuests: d.maxGuests ?? null,
    minHours: (d.minHours as number) ?? 1,
    maxHours: (d.maxHours as number) ?? 4,
    sort: (d.sort as number) ?? 100,
    status: coerceStatus(d.status),
    photoUrl: (d.photoUrl as string) || null,
  };
}

export const isLounge = (r?: Pick<Resource, "type"> | null): boolean => r?.type === "lounge";

export function activeResources(list: Resource[]): Resource[] {
  return (list || [])
    .filter((r) => r.status === "active" || (!r.status && r.name))
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
}

export async function loadResources(): Promise<Resource[]> {
  if (isDemo()) return FALLBACK_RESOURCES.map((r) => ({ ...r }));
  try {
    const snap = await getDocs(collection(db(), "resources"));
    if (snap.empty) return FALLBACK_RESOURCES.map((r) => ({ ...r }));
    return snap.docs
      .map((d) => normalizeResource(d.id, d.data()))
      .sort((a, b) => a.sort - b.sort);
  } catch (e) {
    enterDemoMode(e);
    return FALLBACK_RESOURCES.map((r) => ({ ...r }));
  }
}

export async function loadRateRules(): Promise<RateRule[]> {
  if (isDemo()) return FALLBACK_RATE_RULES.map((r) => ({ ...r }));
  try {
    const snap = await getDocs(collection(db(), "rateRules"));
    if (snap.empty) return FALLBACK_RATE_RULES.map((r) => ({ ...r }));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as RateRule);
  } catch (e) {
    console.warn("rateRules load failed — using fallback", e);
    return FALLBACK_RATE_RULES.map((r) => ({ ...r }));
  }
}

export async function importFallbackResources(): Promise<number> {
  for (const r of FALLBACK_RESOURCES) {
    await setDoc(
      doc(db(), "resources", r.id),
      { ...r, updatedAt: serverTimestamp(), createdAt: serverTimestamp() },
      { merge: true },
    );
  }
  return FALLBACK_RESOURCES.length;
}

export async function importFallbackRateRules(): Promise<number> {
  for (const { id, ...rest } of FALLBACK_RATE_RULES) {
    await setDoc(doc(db(), "rateRules", id), { ...rest, updatedAt: serverTimestamp() }, { merge: true });
  }
  return FALLBACK_RATE_RULES.length;
}
