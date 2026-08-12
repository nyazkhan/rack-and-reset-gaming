/**
 * Rack & Reset Gaming — shared Firebase config + helpers
 * Used by index.html, admin.html, kitchen.html, dashboard.html
 */
export const firebaseConfig = {
  apiKey: "AIzaSyDAJ2WgIaGF0d2VxawtAOxTI-h2oYEALGE",
  authDomain: "tedberry-1.firebaseapp.com",
  projectId: "tedberry-1",
  storageBucket: "tedberry-1.firebasestorage.app",
  messagingSenderId: "204715430302",
  appId: "1:204715430302:web:9af2547d68e4d134a7c68f",
};

/** Client-side UI gate only — real protection is Firestore rules */
export const ADMIN_EMAILS = [
  "khannyaz1705@gmail.com",
  "1994chauhan7@gmail.com",
];

/** Fallback resources until Phase 1 migrates to Firestore `resources` */
export const FALLBACK_RESOURCES = [
  { id: "snooker-1", name: "Snooker · Table 1", rate: 300, type: "snooker", meta: "12 ft · full size", cta: "Book this table", sort: 10, status: "active" },
  { id: "pool-1", name: "Pool · Table 1", rate: 200, type: "pool", meta: "8 ft · Aramith set", cta: "Book this table", sort: 20, status: "active" },
  { id: "pool-2", name: "Pool · Table 2", rate: 200, type: "pool", meta: "8 ft · Aramith set", cta: "Book this table", sort: 30, status: "active" },
  { id: "ps-1", name: "PlayStation · Station 1", rate: 150, type: "console", meta: "PS5 · dual sense", cta: "Book this station", sort: 40, status: "active" },
  { id: "ps-2", name: "PlayStation · Station 2", rate: 150, type: "console", meta: "PS5 · dual sense", cta: "Book this station", sort: 50, status: "active" },
  { id: "lounge-1", name: "Atmosphere · Lounge 1", rate: 200, type: "lounge", meta: "Group table · Wi‑Fi · service", cta: "Book lounge", minGuests: 2, maxGuests: 8, sort: 60, status: "active" },
  { id: "lounge-2", name: "Atmosphere · Lounge 2", rate: 200, type: "lounge", meta: "Group table · Wi‑Fi · service", cta: "Book lounge", minGuests: 2, maxGuests: 8, sort: 70, status: "active" },
];

export const CLOSE_H = 26;
export const LAST_START = 25;
export const OPEN_H = 10;

export const pad = (n) => String(n).padStart(2, "0");
export const inr = (n) => "₹" + Math.round(n || 0).toLocaleString("en-IN");
export const esc = (x) =>
  String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const fmtH = (h) => {
  const m = (h % 1) * 60;
  const hh = Math.floor(h) % 24;
  const ap = hh >= 12 ? "pm" : "am";
  const d = hh % 12 || 12;
  return d + (m ? ":30" : ":00") + " " + ap;
};

export const todayStr = () => {
  const d = new Date();
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
};

export const shiftDate = (iso, delta) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + delta);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
};

export const isAdminEmail = (email) =>
  ADMIN_EMAILS.includes(String(email || "").toLowerCase());

/**
 * Load role doc for uid. Returns 'admin' | 'staff' | 'kitchen' | 'customer' | null
 */
export async function getUserRole(db, F, uid, email) {
  if (isAdminEmail(email)) return "admin";
  if (!uid || !db || !F) return "customer";
  try {
    const snap = await F.getDoc(F.doc(db, "roles", uid));
    if (snap.exists() && snap.data().role) return snap.data().role;
  } catch (_) {}
  return "customer";
}

export function stationType(name) {
  if (!name) return "Other";
  if (name.includes("Snooker")) return "Snooker";
  if (name.includes("Pool")) return "Pool";
  if (name.includes("PlayStation") || name.includes("console")) return "PlayStation";
  if (name.includes("Atmosphere") || name.includes("Lounge")) return "Atmosphere";
  return "Other";
}

/** Map legacy type strings used in UI thumbs */
export function thumbType(type) {
  if (type === "console") return "ps";
  if (type === "lounge") return "atmosphere";
  return type || "pool";
}
