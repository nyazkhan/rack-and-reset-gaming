import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db, isDemo } from "@/services/firebase";
import { VENUE } from "@/lib/constants";

/**
 * settings/public — venue branding every visitor may read.
 * Kept separate from settings/ops because the rules restrict that document to
 * staff, and the public site needs branding before anyone signs in.
 */
export interface PublicSettings {
  brandName: string;
}

export const DEFAULT_PUBLIC: PublicSettings = { brandName: VENUE.name };

export async function loadPublicSettings(): Promise<PublicSettings> {
  if (isDemo()) return { ...DEFAULT_PUBLIC };
  try {
    const snap = await getDoc(doc(db(), "settings", "public"));
    if (!snap.exists()) return { ...DEFAULT_PUBLIC };
    const d = snap.data();
    return {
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
  waEnabled: boolean;
  waNumber: string;
  waNamespace: string;
  waLanguage: string;
  waTemplateBookingConfirm: string;
  waTemplateReminder: string;
  waTemplateOrderReady: string;
  waTemplateReceipt: string;
  /** Days a shared bill link stays alive. */
  receiptLinkDays: number;
  /** Views allowed per bill link; 0 means unlimited until it expires. */
  receiptMaxViews: number;
  notifyConfirm: boolean;
  notifyRemind: boolean;
  notifyReady: boolean;
  notifyReceipt: boolean;
  notifyWhatsApp: boolean;
}

export const DEFAULT_OPS: OpsSettings = {
  waEnabled: false,
  waNumber: "917838329347",
  waNamespace: "",
  waLanguage: "en",
  waTemplateBookingConfirm: "",
  waTemplateReminder: "",
  waTemplateOrderReady: "",
  waTemplateReceipt: "",
  receiptLinkDays: 7,
  receiptMaxViews: 0,
  notifyConfirm: true,
  notifyRemind: true,
  notifyReady: true,
  notifyReceipt: false,
  notifyWhatsApp: true,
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
