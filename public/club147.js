/**
 * Rack & Reset Gaming — shared Firebase config + helpers
 */
export const firebaseConfig = {
  apiKey: "AIzaSyDAJ2WgIaGF0d2VxawtAOxTI-h2oYEALGE",
  authDomain: "tedberry-1.firebaseapp.com",
  projectId: "tedberry-1",
  storageBucket: "tedberry-1.firebasestorage.app",
  messagingSenderId: "204715430302",
  appId: "1:204715430302:web:9af2547d68e4d134a7c68f",
};

export const ADMIN_EMAILS = [
  "khannyaz1705@gmail.com",
  "1994chauhan7@gmail.com",
];

export const FALLBACK_RESOURCES = [
  { id: "snooker-1", name: "Snooker · Table 1", rate: 300, type: "snooker", meta: "12 ft · full size", cta: "Book this table", minHours: 1, maxHours: 4, sort: 10, status: "active" },
  { id: "pool-1", name: "Pool · Table 1", rate: 200, type: "pool", meta: "8 ft · Aramith set", cta: "Book this table", minHours: 1, maxHours: 4, sort: 20, status: "active" },
  { id: "pool-2", name: "Pool · Table 2", rate: 200, type: "pool", meta: "8 ft · Aramith set", cta: "Book this table", minHours: 1, maxHours: 4, sort: 30, status: "active" },
  { id: "ps-1", name: "PlayStation · Station 1", rate: 150, type: "console", meta: "PS5 · dual sense · per station", cta: "Book this station", minHours: 1, maxHours: 4, sort: 40, status: "active" },
  { id: "ps-2", name: "PlayStation · Station 2", rate: 150, type: "console", meta: "PS5 · dual sense · per station", cta: "Book this station", minHours: 1, maxHours: 4, sort: 50, status: "active" },
  { id: "lounge-1", name: "Atmosphere · Lounge 1", rate: 200, type: "lounge", meta: "Group table · flat hourly · Wi‑Fi", cta: "Book lounge", minGuests: 2, maxGuests: 8, minHours: 1, maxHours: 4, sort: 60, status: "active" },
  { id: "lounge-2", name: "Atmosphere · Lounge 2", rate: 200, type: "lounge", meta: "Group table · flat hourly · Wi‑Fi", cta: "Book lounge", minGuests: 2, maxGuests: 8, minHours: 1, maxHours: 4, sort: 70, status: "active" },
];

export const FALLBACK_RATE_RULES = [
  {
    id: "happy-hours",
    scope: "all",
    days: [1, 2, 3, 4, 5],
    fromH: 12,
    toH: 16,
    kind: "percent",
    value: 20,
    label: "Happy hours",
    active: true,
  },
];

export const CLOSE_H = 26;
export const LAST_START = 25;
export const OPEN_H = 10;

export const RESOURCE_TYPES = [
  { id: "snooker", label: "Snooker" },
  { id: "pool", label: "Pool" },
  { id: "console", label: "PlayStation / Console" },
  { id: "lounge", label: "Atmosphere / Lounge" },
];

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

export async function getUserRole(db, F, uid, email) {
  if (isAdminEmail(email)) return "admin";
  if (!uid || !db || !F) return "customer";
  try {
    const snap = await F.getDoc(F.doc(db, "roles", uid));
    if (snap.exists() && snap.data().role) return snap.data().role;
  } catch (_) {}
  return "customer";
}

/** Set or clear a user's app role (admin-only write via rules) */
export async function setUserRole(db, F, uid, role, meta = {}) {
  const { doc, setDoc, deleteDoc, serverTimestamp } = F;
  const ref = doc(db, "roles", uid);
  if (!role || role === "customer") {
    try {
      await deleteDoc(ref);
    } catch (_) {}
    return "customer";
  }
  await setDoc(
    ref,
    {
      role,
      email: meta.email || "",
      name: meta.name || "",
      updatedAt: serverTimestamp(),
      updatedBy: meta.updatedBy || null,
    },
    { merge: true }
  );
  return role;
}

/** Ensure a directory stub exists so the user appears in Admin → Users */
export async function ensureUserDirectory(db, F, user) {
  if (!user?.uid || !db || !F) return;
  const { doc, setDoc, getDoc, serverTimestamp } = F;
  const ref = doc(db, "customers", user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const patch = {};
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

export function stationType(nameOrType) {
  const s = String(nameOrType || "");
  if (s === "snooker" || s.includes("Snooker")) return "Snooker";
  if (s === "pool" || s.includes("Pool")) return "Pool";
  if (s === "console" || s.includes("PlayStation") || s.includes("console")) return "PlayStation";
  if (s === "lounge" || s.includes("Atmosphere") || s.includes("Lounge")) return "Atmosphere";
  return "Other";
}

export function thumbType(type) {
  if (type === "console" || type === "ps") return "ps";
  if (type === "lounge" || type === "atmosphere") return "atmosphere";
  return type || "pool";
}

export function isLounge(r) {
  return r && (r.type === "lounge" || r.type === "atmosphere");
}

export function activeResources(list) {
  return (list || [])
    .filter((r) => r.status === "active" || (!r.status && r.name))
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
}

/** Normalize Firestore / fallback resource docs */
export function normalizeResource(id, data) {
  const d = data || {};
  return {
    id: id || d.id,
    name: d.name || "Untitled",
    type: d.type === "ps" || d.type === "atmosphere" ? (d.type === "ps" ? "console" : "lounge") : d.type || "pool",
    rate: Number(d.rate) || 0,
    meta: d.meta || "",
    cta: d.cta || "Book",
    minGuests: d.minGuests ?? null,
    maxGuests: d.maxGuests ?? null,
    minHours: d.minHours ?? 1,
    maxHours: d.maxHours ?? 4,
    sort: d.sort ?? 100,
    status: d.status || "active",
    photoUrl: d.photoUrl || null,
  };
}

export async function loadResources(db, F) {
  try {
    const snap = await F.getDocs(F.collection(db, "resources"));
    if (snap.empty) return FALLBACK_RESOURCES.map((r) => normalizeResource(r.id, r));
    return snap.docs
      .map((d) => normalizeResource(d.id, d.data()))
      .sort((a, b) => a.sort - b.sort);
  } catch (e) {
    console.warn("resources load failed — using fallback", e);
    return FALLBACK_RESOURCES.map((r) => normalizeResource(r.id, r));
  }
}

export async function loadRateRules(db, F) {
  try {
    const snap = await F.getDocs(F.collection(db, "rateRules"));
    if (snap.empty) return FALLBACK_RATE_RULES.map((r) => ({ ...r }));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn("rateRules load failed — using fallback", e);
    return FALLBACK_RATE_RULES.map((r) => ({ ...r }));
  }
}

function ruleApplies(rule, resource, date, hour) {
  if (!rule || rule.active === false) return false;
  const wd = new Date(date + "T12:00").getDay();
  const days = rule.days || [0, 1, 2, 3, 4, 5, 6];
  if (!days.includes(wd)) return false;
  if (hour < (rule.fromH ?? 0) || hour >= (rule.toH ?? 24)) return false;
  const scope = rule.scope || "all";
  if (scope === "all") return true;
  if (scope === resource.id || scope === resource.type) return true;
  return false;
}

/**
 * Happy-hour (and future rules) discount for a booking window.
 * Applies to snooker, pool, console, and lounge when scope is "all".
 */
export function tableCharge(date, startH, hours, resource, rateRules) {
  const rate = Number(resource?.rate) || 0;
  if (startH === null || startH === undefined) return { amt: rate * hours, disc: 0, labels: [] };
  const rules = (rateRules || FALLBACK_RATE_RULES).filter((r) => r.active !== false);
  let disc = 0;
  const labels = new Set();
  for (let k = 0; k < hours * 2; k++) {
    const h = startH + k * 0.5;
    let slotDisc = 0;
    for (const rule of rules) {
      if (!ruleApplies(rule, resource, date, h)) continue;
      if (rule.kind === "percent") {
        slotDisc = Math.max(slotDisc, (rate / 2) * ((rule.value || 0) / 100));
        if (rule.label) labels.add(rule.label);
      } else if (rule.kind === "flat") {
        slotDisc = Math.max(slotDisc, Math.min(rate / 2, rule.value || 0));
        if (rule.label) labels.add(rule.label);
      }
    }
    disc += slotDisc;
  }
  disc = Math.round(disc);
  return { amt: rate * hours - disc, disc, labels: [...labels] };
}

export async function importFallbackResources(db, F) {
  const { setDoc, doc, serverTimestamp } = F;
  for (const r of FALLBACK_RESOURCES) {
    await setDoc(doc(db, "resources", r.id), {
      ...r,
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    }, { merge: true });
  }
  return FALLBACK_RESOURCES.length;
}

export async function importFallbackRateRules(db, F) {
  const { setDoc, doc, serverTimestamp } = F;
  for (const r of FALLBACK_RATE_RULES) {
    const { id, ...rest } = r;
    await setDoc(doc(db, "rateRules", id), {
      ...rest,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }
  return FALLBACK_RATE_RULES.length;
}

/** Match booking.table name → resource id */
export function matchResourceId(resources, tableName) {
  const hit = (resources || []).find((r) => r.name === tableName);
  return hit ? hit.id : null;
}

/** beverages / cold drinks → bar; everything else → kitchen (one queue, station badge) */
export function stationForItem(nameOrCat) {
  const s = String(nameOrCat || "").toLowerCase();
  if (
    s.includes("beverage") ||
    s.includes("drink") ||
    s.includes("water") ||
    s.includes("lassi") ||
    s.includes("chaach") ||
    s.includes("juice") ||
    s.includes("tea") ||
    s.includes("coffee") ||
    s.includes("soda") ||
    s.includes("cold")
  ) {
    return "bar";
  }
  return "kitchen";
}

export function cartToOrderItems(cartValues) {
  return (cartValues || []).map((c) => ({
    name: c.name,
    variant: c.variant || null,
    qty: c.qty || 1,
    price: c.price || 0,
    note: c.note || "",
    station: stationForItem(c.cat || c.name),
  }));
}

export function orderAmounts(items) {
  const amount = (items || []).reduce((a, x) => a + (x.qty || 0) * (x.price || 0), 0);
  const gst = Math.round(amount * 0.05);
  return { amount, gst, total: amount + gst };
}

/**
 * Next daily KOT number via counters/{date}.kot
 * Uses increment + read (good enough); prefers transaction when available.
 */
export async function nextKot(db, F, dateStr) {
  const { doc, getDoc, setDoc, runTransaction, increment } = F;
  const ref = doc(db, "counters", dateStr);
  if (typeof runTransaction === "function") {
    try {
      return await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const next = (snap.exists() ? Number(snap.data().kot) || 0 : 0) + 1;
        tx.set(ref, { kot: next, date: dateStr }, { merge: true });
        return next;
      });
    } catch (_) {
      /* fall through */
    }
  }
  if (typeof increment === "function") {
    await setDoc(ref, { kot: increment(1), date: dateStr }, { merge: true });
    const snap = await getDoc(ref);
    return Number(snap.data()?.kot) || 1;
  }
  const snap = await getDoc(ref);
  const next = (snap.exists() ? Number(snap.data().kot) || 0 : 0) + 1;
  await setDoc(ref, { kot: next, date: dateStr }, { merge: true });
  return next;
}

/**
 * Create an orders/{id} ticket. Keeps booking.food array as denormalised mirror for 1 week.
 */
export async function createOrder(db, F, payload) {
  const { collection, addDoc, serverTimestamp } = F;
  const date = payload.date || todayStr();
  const items = payload.items || [];
  const { amount, gst } = orderAmounts(items);
  const kot = payload.kot || (await nextKot(db, F, date));
  const stations = [...new Set(items.map((i) => i.station || "kitchen"))];
  const station = stations.length === 1 ? stations[0] : "kitchen"; // mixed → kitchen column for now
  const docBody = {
    bookingId: payload.bookingId || null,
    uid: payload.uid || null,
    resourceId: payload.resourceId || null,
    resource: payload.resource || payload.table || "",
    kot,
    items,
    amount,
    gst,
    status: payload.status || "placed",
    date,
    placedAt: serverTimestamp(),
    readyAt: null,
    servedAt: null,
    station,
    source: payload.source || "web",
  };
  const ref = await addDoc(collection(db, "orders"), docBody);
  return { id: ref.id, kot, amount, gst, ...docBody };
}

/** Migrate legacy booking.food arrays → orders (status served) */
export async function migrateFoodArraysToOrders(db, F, bookings) {
  const { collection, query, where, getDocs, addDoc, serverTimestamp } = F;
  let created = 0;
  for (const b of bookings || []) {
    const food = b.food || [];
    if (!food.length || !b.id) continue;
    // skip if an order already exists for this booking
    try {
      const existing = await getDocs(
        query(collection(db, "orders"), where("bookingId", "==", b.id))
      );
      if (!existing.empty) continue;
    } catch (_) {
      /* index may still build — continue carefully */
    }
    const items = cartToOrderItems(food);
    const { amount, gst } = orderAmounts(items);
    await addDoc(collection(db, "orders"), {
      bookingId: b.id,
      uid: b.uid || null,
      resourceId: b.resourceId || null,
      resource: b.table || b.resource || "",
      kot: 0,
      items,
      amount: typeof b.foodAmt === "number" ? b.foodAmt : amount,
      gst: typeof b.gst === "number" ? b.gst : gst,
      status: "served",
      date: b.date || todayStr(),
      placedAt: serverTimestamp(),
      readyAt: serverTimestamp(),
      servedAt: serverTimestamp(),
      station: "kitchen",
      source: "migration",
    });
    created++;
  }
  return created;
}

/** Cancel own booking + free the public slot (slot id mirrors booking id) */
export async function cancelBooking(db, F, bookingId, reason = "customer") {
  const { doc, updateDoc, deleteDoc, serverTimestamp } = F;
  await updateDoc(doc(db, "bookings", bookingId), {
    status: "cancelled",
    cancelledAt: serverTimestamp(),
    cancelReason: reason,
  });
  try {
    await deleteDoc(doc(db, "slots", bookingId));
  } catch (_) {
    /* slot may already be gone */
  }
}

/** Can the customer still cancel? Free cancel up to 2 hours before start. */
export function canCancelBooking(b, now = new Date()) {
  if (!b || b.status !== "confirmed") return false;
  const [y, m, d] = String(b.date || "").split("-").map(Number);
  if (!y) return false;
  const start = new Date(y, m - 1, d, 0, 0, 0);
  const h = Number(b.startH) || 0;
  start.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0);
  // overnight starts after midnight (25 = 1am next calendar day conceptually stored as same date late)
  if (h >= 24) start.setDate(start.getDate() + 1);
  return start.getTime() - now.getTime() >= 2 * 60 * 60 * 1000;
}

export function billLinesFromBooking(b, orders = []) {
  const lines = [];
  const hours = b.hours || 0;
  const tableAmt = typeof b.tableAmt === "number" ? b.tableAmt : (b.rate || 0) * hours;
  if (tableAmt > 0) {
    lines.push({
      kind: "table",
      label: `${b.table || b.resource || "Table"} · ${hours}h`,
      qty: 1,
      amount: tableAmt,
    });
  }
  if (b.discount) {
    lines.push({ kind: "discount", label: "Happy hours discount", qty: 1, amount: -Math.abs(b.discount) });
  }
  const fromOrders = [];
  for (const o of orders || []) {
    for (const it of o.items || []) {
      fromOrders.push({
        kind: "food",
        label: it.variant ? `${it.name} · ${it.variant}` : it.name,
        qty: it.qty || 1,
        amount: (it.qty || 1) * (it.price || 0),
        kot: o.kot,
      });
    }
  }
  if (fromOrders.length) {
    lines.push(...fromOrders);
  } else {
    for (const f of b.food || []) {
      lines.push({
        kind: "food",
        label: f.name,
        qty: f.qty || 1,
        amount: (f.qty || 1) * (f.price || 0),
      });
    }
  }
  const foodAmt =
    typeof b.foodAmt === "number"
      ? b.foodAmt
      : fromOrders.reduce((a, x) => a + x.amount, 0) ||
        (b.food || []).reduce((a, f) => a + (f.qty || 0) * (f.price || 0), 0);
  const gst = typeof b.gst === "number" ? b.gst : Math.round(foodAmt * 0.05);
  if (gst) lines.push({ kind: "gst", label: "GST 5% (food)", qty: 1, amount: gst });
  const total =
    typeof b.total === "number"
      ? b.total
      : lines.reduce((a, x) => a + (x.amount || 0), 0);
  return { lines, foodAmt, gst, tableAmt, total };
}

/**
 * Recompute customers/{uid} from bookings (preserves notes + banned).
 * Call after booking or from dashboard "sync".
 */
export async function syncCustomerProfile(db, F, uid, meta = {}) {
  if (!uid) return null;
  const { collection, query, where, getDocs, doc, getDoc, setDoc, serverTimestamp } = F;
  const snap = await getDocs(query(collection(db, "bookings"), where("uid", "==", uid)));
  const bookings = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const active = bookings.filter((b) => b.status !== "cancelled");
  let totalSpend = 0,
    totalHours = 0,
    foodSpend = 0,
    visits = 0;
  const itemCounts = {};
  const resourceCounts = {};
  let first = null,
    last = null,
    lastPhone = "",
    lastName = "",
    lastEmail = "";
  for (const b of active) {
    visits++;
    totalSpend += Number(b.total) || 0;
    totalHours += Number(b.hours) || 0;
    foodSpend += Number(b.foodAmt) || 0;
    if (b.phone) lastPhone = b.phone;
    if (b.name) lastName = b.name;
    if (b.email) lastEmail = b.email;
    const d = b.date || "";
    if (d && (!first || d < first)) first = d;
    if (d && (!last || d > last)) last = d;
    const rid = b.resourceId || b.table || "";
    if (rid) resourceCounts[rid] = (resourceCounts[rid] || 0) + 1;
    for (const f of b.food || []) {
      if (f.name) itemCounts[f.name] = (itemCounts[f.name] || 0) + (f.qty || 1);
    }
  }
  const favRes = Object.entries(resourceCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const favItem = Object.entries(itemCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const pref = doc(db, "customers", uid);
  const existing = await getDoc(pref);
  const prev = existing.exists() ? existing.data() : {};
  const paidVisits = bookings.filter(
    (b) => b.status === "completed" || (b.status === "confirmed" && (b.paid === true || b.payMethod === "online"))
  ).length;
  // 1 free hour credit per 10 paid visits, minus redeemed
  const earned = Math.floor(paidVisits / 10);
  const redeemed = Number(prev.loyaltyRedeemed) || 0;
  const body = {
    email: meta.email || lastEmail || prev.email || "",
    name: meta.name || lastName || prev.name || "",
    phone: meta.phone || lastPhone || prev.phone || "",
    visits,
    totalSpend,
    totalHours,
    foodSpend,
    favouriteResourceId: favRes,
    favouriteItem: favItem,
    firstSeen: prev.firstSeen || first || todayStr(),
    lastSeen: last || todayStr(),
    notes: prev.notes || "",
    banned: !!prev.banned,
    membership: prev.membership || "none",
    notifySms: prev.notifySms !== false,
    notifyWhatsApp: prev.notifyWhatsApp !== false,
    paidVisits,
    loyaltyEarned: earned,
    loyaltyRedeemed: redeemed,
    loyaltyCredits: Math.max(0, earned - redeemed),
    updatedAt: serverTimestamp(),
  };
  await setDoc(pref, body, { merge: true });
  return { ...body, id: uid, bookings };
}

/** Staff redeems one loyalty free-hour credit */
export async function redeemLoyaltyCredit(db, F, uid) {
  const { doc, getDoc, setDoc, increment } = F;
  const ref = doc(db, "customers", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("Customer not found");
  const c = snap.data();
  const credits = Number(c.loyaltyCredits) || 0;
  if (credits < 1) throw new Error("No loyalty credits left");
  await setDoc(
    ref,
    {
      loyaltyRedeemed: (Number(c.loyaltyRedeemed) || 0) + 1,
      loyaltyCredits: credits - 1,
    },
    { merge: true }
  );
  return credits - 1;
}

/** Light bump after a fresh booking (dashboard sync corrects drift) */
export async function upsertCustomerFromBooking(db, F, booking, user) {
  const uid = booking.uid || user?.uid;
  if (!uid) return;
  try {
    await syncCustomerProfile(db, F, uid, {
      email: booking.email || user?.email || "",
      name: booking.name || user?.displayName || "",
      phone: booking.phone || "",
    });
  } catch (e) {
    console.warn("Customer profile sync failed", e);
  }
}

/** Backfill all customers from a bookings array (admin / one-shot) */
export async function backfillCustomersFromBookings(db, F, bookings) {
  const byUid = {};
  for (const b of bookings || []) {
    if (!b.uid) continue;
    (byUid[b.uid] ||= []).push(b);
  }
  let n = 0;
  for (const uid of Object.keys(byUid)) {
    await syncCustomerProfile(db, F, uid);
    n++;
  }
  return n;
}


