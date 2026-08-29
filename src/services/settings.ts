import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db, isDemo } from "@/services/firebase";
import { VENUE } from "@/lib/constants";
import { isThemeId, DEFAULT_THEME_ID } from "@/themes";
import type { ThemeId } from "@/themes";

/**
 * settings/public — venue branding every visitor may read.
 * Kept separate from settings/ops because the rules restrict that document to
 * staff, and the public site needs the default theme before anyone signs in.
 */
export interface PublicSettings {
  defaultTheme: ThemeId;
  brandName: string;
}

export const DEFAULT_PUBLIC: PublicSettings = {
  defaultTheme: DEFAULT_THEME_ID,
  brandName: VENUE.name,
};

export async function loadPublicSettings(): Promise<PublicSettings> {
  if (isDemo()) return { ...DEFAULT_PUBLIC };
  try {
    const snap = await getDoc(doc(db(), "settings", "public"));
    if (!snap.exists()) return { ...DEFAULT_PUBLIC };
    const d = snap.data();
    return {
      defaultTheme: isThemeId(d.defaultTheme) ? d.defaultTheme : DEFAULT_THEME_ID,
      brandName: typeof d.brandName === "string" && d.brandName ? d.brandName : VENUE.name,
    };
  } catch {
    return { ...DEFAULT_PUBLIC };
  }
}

export async function savePublicSettings(patch: Partial<PublicSettings>): Promise<void> {
  await setDoc(doc(db(), "settings", "public"), { ...patch, updatedAt: serverTimestamp() }, { merge: true });
}

/**
 * settings/ops — read by the MSG91 Cloud Functions in functions/index.js.
 * Field names must match exactly; the functions look them up by key.
 * Staff-only under firestore.rules.
 */
export interface OpsSettings {
  // WhatsApp / MSG91 — consumed by Cloud Functions
  waEnabled: boolean;
  waNumber: string;
  waNamespace: string;
  waLanguage: string;
  waTemplateBookingConfirm: string;
  waTemplateReminder: string;
  waTemplateOrderReady: string;
  msgSender: string;
  notifyConfirm: boolean;
  notifyRemind: boolean;
  notifyReady: boolean;
  notifyReceipt: boolean;
  notifyWhatsApp: boolean;

  // Payments (kept for parity; no gateway wired yet)
  razorpayKey: string;
  razorpayMode: string;

  loyaltyEvery: number;
}

export const DEFAULT_OPS: OpsSettings = {
  waEnabled: false,
  waNumber: "917838329347",
  waNamespace: "",
  waLanguage: "en",
  waTemplateBookingConfirm: "",
  waTemplateReminder: "",
  waTemplateOrderReady: "",
  msgSender: "",
  notifyConfirm: true,
  notifyRemind: true,
  notifyReady: true,
  notifyReceipt: false,
  notifyWhatsApp: true,
  razorpayKey: "",
  razorpayMode: "off",
  loyaltyEvery: 10,
};

export async function loadOpsSettings(): Promise<OpsSettings> {
  if (isDemo()) return { ...DEFAULT_OPS };
  try {
    const snap = await getDoc(doc(db(), "settings", "ops"));
    if (!snap.exists()) return { ...DEFAULT_OPS };
    return { ...DEFAULT_OPS, ...snap.data() } as OpsSettings;
  } catch {
    // Non-staff cannot read this document; defaults keep the UI rendering.
    return { ...DEFAULT_OPS };
  }
}

export async function saveOpsSettings(patch: Partial<OpsSettings>): Promise<void> {
  await setDoc(doc(db(), "settings", "ops"), { ...patch, updatedAt: serverTimestamp() }, { merge: true });
}
