import { deleteDoc, doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db, isDemo } from "@/services/firebase";
import { ADMIN_EMAILS } from "./constants";
import type { Role } from "@/types";

export const isAdminEmail = (email?: string | null): boolean =>
  ADMIN_EMAILS.includes(String(email || "").toLowerCase());

export async function getUserRole(uid?: string | null, email?: string | null): Promise<Role> {
  if (isAdminEmail(email)) return "admin";
  if (!uid || isDemo()) return "customer";
  try {
    const snap = await getDoc(doc(db(), "roles", uid));
    const role = snap.exists() ? (snap.data().role as Role | undefined) : undefined;
    if (role) return role;
  } catch {
    /* rules may deny the read for a signed-out user — treat as customer */
  }
  return "customer";
}

export interface RoleMeta {
  email?: string;
  name?: string;
  updatedBy?: string | null;
}

/** Admin-only write (enforced by firestore.rules). "customer" clears the doc. */
export async function setUserRole(uid: string, role: Role, meta: RoleMeta = {}): Promise<Role> {
  const ref = doc(db(), "roles", uid);
  if (!role || role === "customer") {
    try {
      await deleteDoc(ref);
    } catch {
      /* already absent */
    }
    return "customer";
  }
  await setDoc(
    ref,
    {
      role,
      email: meta.email || "",
      name: meta.name || "",
      updatedAt: serverTimestamp(),
      updatedBy: meta.updatedBy ?? null,
    },
    { merge: true },
  );
  return role;
}

/** Local part of an email, or the last four digits — never a blank name. */
function fallbackName(user: User): string {
  if (user.displayName) return user.displayName;
  if (user.email) return user.email.split("@")[0] ?? "Guest";
  if (user.phoneNumber) return `Guest ${user.phoneNumber.slice(-4)}`;
  return "Guest";
}

/**
 * Ensure a directory stub exists so the user shows up in Admin → Users.
 * Accounts arrive by phone or by Google, so either identifier may be absent.
 */
export async function ensureUserDirectory(user: User | null): Promise<void> {
  if (!user?.uid || isDemo()) return;
  const ref = doc(db(), "customers", user.uid);
  const phone = user.phoneNumber ? user.phoneNumber.replace(/^\+91/, "") : "";
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const patch: Record<string, string> = {};
      if (user.email && !data.email) patch.email = user.email;
      if (user.displayName && !data.name) patch.name = user.displayName;
      // A verified number always wins over one typed at the counter.
      if (phone && data.phone !== phone) patch.phone = phone;
      if (Object.keys(patch).length) await setDoc(ref, patch, { merge: true });
      return;
    }
    await setDoc(ref, {
      email: user.email || "",
      name: fallbackName(user),
      phone,
      visits: 0,
      totalSpend: 0,
      totalHours: 0,
      foodSpend: 0,
      firstSeen: serverTimestamp(),
      lastSeen: serverTimestamp(),
      banned: false,
      notes: "",
      source: "auth",
    });
  } catch (e) {
    console.warn("ensureUserDirectory failed", e);
  }
}

const RANK: Record<Role, number> = { customer: 0, kitchen: 1, staff: 2, admin: 3 };

export const roleAtLeast = (role: Role, min: Role): boolean => RANK[role] >= RANK[min];

/** Kitchen is a peer of staff, not a subset — both reach the KOT board. */
export const canSeeKitchen = (role: Role): boolean =>
  role === "kitchen" || role === "staff" || role === "admin";

/**
 * The counter shows money and writes bookings, both of which firestore.rules
 * gates on `isStaff()` — and kitchen is a peer of staff, not a subset. Letting
 * a kitchen login open /floor gives them a permanently empty screen.
 */
export const canSeeCounter = (role: Role): boolean => role === "staff" || role === "admin";

export const canSeeAdmin = (role: Role): boolean => role === "admin";
export const canSeePrint = (role: Role): boolean => role === "admin" || role === "staff";
