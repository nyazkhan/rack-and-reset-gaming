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

/** Ensure a directory stub exists so the user shows up in Admin → Users. */
export async function ensureUserDirectory(user: User | null): Promise<void> {
  if (!user?.uid || isDemo()) return;
  const ref = doc(db(), "customers", user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const patch: Record<string, string> = {};
      if (user.email && !snap.data().email) patch.email = user.email;
      if (user.displayName && !snap.data().name) patch.name = user.displayName;
      if (Object.keys(patch).length) await setDoc(ref, patch, { merge: true });
      return;
    }
    await setDoc(ref, {
      email: user.email || "",
      name: user.displayName || (user.email || "").split("@")[0] || "Guest",
      phone: "",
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

export const canSeeAdmin = (role: Role): boolean => role === "admin";
export const canSeePrint = (role: Role): boolean => role === "admin" || role === "staff";
