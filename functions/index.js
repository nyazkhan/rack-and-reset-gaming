/**
 * Rack & Reset — MSG91 WhatsApp Cloud Functions
 *
 * Triggers:
 *   - onOrderReady          → order status → ready
 *   - onBookingConfirmed    → booking created (confirmed) or status → confirmed
 *   - bookingReminders      → every 15 min, ~1 hr before start
 *
 * Secrets:
 *   firebase functions:secrets:set MSG91_AUTHKEY
 *
 * Non-secret config lives in Firestore settings/ops (admin Settings tab).
 * Do not deploy until Blaze + MSG91 WhatsApp + approved templates are ready.
 */

const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { onDocumentUpdated, onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { logger } = require("firebase-functions");
const { sendWhatsAppTemplate, toWaPhone } = require("./msg91");
const { mintToken, isPrefetch, renderReceipt, renderGone } = require("./receipt");

initializeApp();
const db = getFirestore();

const msg91Authkey = defineSecret("MSG91_AUTHKEY");

const REGION = "asia-south1";

/** Kept in step with src/lib/constants.ts — the customer sees this on the bill. */
const VENUE = {
  name: "Rack & Reset Gaming",
  addressShort: "Sector 86, Faridabad",
  phone: "+91 78383 29347",
};
const SITE_ORIGIN = "https://www.rackresetgaming.com";

const DEFAULT_LINK_DAYS = 7;

async function loadOpsSettings() {
  const snap = await db.doc("settings/ops").get();
  return snap.exists ? snap.data() : {};
}

async function customerAllowsWhatsApp(uid) {
  if (!uid || String(uid).startsWith("phone-") || uid === "walkin") return true;
  try {
    const snap = await db.doc(`customers/${uid}`).get();
    if (!snap.exists) return true;
    return snap.data().notifyWhatsApp !== false;
  } catch (e) {
    logger.warn("customerAllowsWhatsApp failed", e);
    return true;
  }
}

async function resolvePhone({ phone, uid, bookingId }) {
  if (toWaPhone(phone)) return phone;
  if (bookingId) {
    const b = await db.doc(`bookings/${bookingId}`).get();
    if (b.exists && toWaPhone(b.data().phone)) return b.data().phone;
  }
  if (uid && !String(uid).startsWith("phone-")) {
    const c = await db.doc(`customers/${uid}`).get();
    if (c.exists && toWaPhone(c.data().phone)) return c.data().phone;
  }
  return null;
}

function fmtBookingWhen(b) {
  const date = b.date || "";
  const start = Number(b.startH);
  if (Number.isNaN(start)) return date;
  const h = Math.floor(start);
  const m = Math.round((start - h) * 60);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = ((h + 11) % 12) + 1;
  const mm = String(m).padStart(2, "0");
  return `${date} ${h12}:${mm} ${ampm}`;
}

async function trySend({
  authkey,
  settings,
  kind,
  phone,
  uid,
  bodyValues,
  templateField,
  flagPath,
  docRef,
}) {
  if (settings.waEnabled !== true) {
    logger.info("WhatsApp not enabled in settings/ops (waEnabled must be true)");
    return { skipped: "disabled" };
  }
  if (settings[kind] === false) {
    // kind maps to notifyConfirm / notifyReady / notifyRemind
    logger.info(`Notify ${kind} off in settings`);
    return { skipped: "setting_off" };
  }
  if (!(await customerAllowsWhatsApp(uid))) {
    return { skipped: "opt_out" };
  }

  const templateName = settings[templateField];
  if (!templateName) {
    logger.warn(`Missing template: ${templateField}`);
    return { skipped: "no_template" };
  }

  const integrated =
    settings.waNumber || settings.integratedNumber || "917838329347";

  try {
    const result = await sendWhatsAppTemplate({
      authkey,
      integratedNumber: integrated,
      templateName,
      namespace: settings.waNamespace || "",
      language: settings.waLanguage || "en",
      toPhone: phone,
      bodyValues,
    });

    const patch = {
      [flagPath]: true,
      [`waMeta.${flagPath}`]: {
        at: FieldValue.serverTimestamp(),
        ok: result.ok,
        status: result.status,
        to: result.to,
        template: templateName,
        response: typeof result.body === "object" ? result.body : { raw: result.body },
      },
    };
    await docRef.set(patch, { merge: true });

    if (!result.ok) {
      logger.error("MSG91 WhatsApp failed", result);
      return { error: result };
    }
    logger.info("MSG91 WhatsApp sent", { to: result.to, template: templateName });
    return { ok: true, result };
  } catch (e) {
    logger.error("MSG91 WhatsApp exception", e);
    await docRef.set(
      {
        [`waMeta.${flagPath}`]: {
          at: FieldValue.serverTimestamp(),
          ok: false,
          error: String(e.message || e),
        },
      },
      { merge: true }
    );
    return { error: e };
  }
}

/** Order status → ready */
exports.onOrderReady = onDocumentUpdated(
  {
    document: "orders/{orderId}",
    region: REGION,
    secrets: [msg91Authkey],
  },
  async (event) => {
    const before = event.data.before.data() || {};
    const after = event.data.after.data() || {};
    if (before.status === "ready" || after.status !== "ready") return;
    if (after.waReadySent) return;

    const settings = await loadOpsSettings();
    const phone = await resolvePhone({
      phone: after.phone,
      uid: after.uid,
      bookingId: after.bookingId,
    });
    if (!toWaPhone(phone)) {
      logger.info("No phone for order", event.params.orderId);
      return;
    }

    const name = after.name || "Guest";
    // Prefer booking name if present
    let guestName = name;
    if (after.bookingId) {
      const b = await db.doc(`bookings/${after.bookingId}`).get();
      if (b.exists) guestName = b.data().name || guestName;
    }

    await trySend({
      authkey: msg91Authkey.value(),
      settings,
      kind: "notifyReady",
      phone,
      uid: after.uid,
      templateField: "waTemplateOrderReady",
      flagPath: "waReadySent",
      docRef: event.data.after.ref,
      // Template vars (approve in MSG91 to match):
      // {{1}} name  {{2}} KOT#  {{3}} table/resource
      bodyValues: [
        guestName,
        String(after.kot || "—"),
        after.resource || after.table || "Counter",
      ],
    });
  }
);

/** New booking (usually status confirmed) */
exports.onBookingCreated = onDocumentCreated(
  {
    document: "bookings/{bookingId}",
    region: REGION,
    secrets: [msg91Authkey],
  },
  async (event) => {
    const b = event.data.data() || {};
    if (b.status !== "confirmed") return;
    if (b.waConfirmSent) return;
    if (!toWaPhone(b.phone)) {
      logger.info("No phone on new booking", event.params.bookingId);
      return;
    }

    const settings = await loadOpsSettings();
    await trySend({
      authkey: msg91Authkey.value(),
      settings,
      kind: "notifyConfirm",
      phone: b.phone,
      uid: b.uid,
      templateField: "waTemplateBookingConfirm",
      flagPath: "waConfirmSent",
      docRef: event.data.ref,
      // {{1}} name  {{2}} code  {{3}} when  {{4}} table
      bodyValues: [
        b.name || "Guest",
        b.code || "—",
        fmtBookingWhen(b),
        b.table || b.resource || "—",
      ],
    });
  }
);

/** Status flipped to confirmed (rare path) */
exports.onBookingConfirmed = onDocumentUpdated(
  {
    document: "bookings/{bookingId}",
    region: REGION,
    secrets: [msg91Authkey],
  },
  async (event) => {
    const before = event.data.before.data() || {};
    const after = event.data.after.data() || {};
    if (before.status === "confirmed" || after.status !== "confirmed") return;
    if (after.waConfirmSent) return;
    if (!toWaPhone(after.phone)) return;

    const settings = await loadOpsSettings();
    await trySend({
      authkey: msg91Authkey.value(),
      settings,
      kind: "notifyConfirm",
      phone: after.phone,
      uid: after.uid,
      templateField: "waTemplateBookingConfirm",
      flagPath: "waConfirmSent",
      docRef: event.data.after.ref,
      bodyValues: [
        after.name || "Guest",
        after.code || "—",
        fmtBookingWhen(after),
        after.table || after.resource || "—",
      ],
    });
  }
);

/**
 * Reminder ~1 hour before booking start.
 * Venue local time ≈ Asia/Kolkata; bookings use date + startH (decimal hours).
 */
exports.bookingReminders = onSchedule(
  {
    schedule: "every 15 minutes",
    timeZone: "Asia/Kolkata",
    region: REGION,
    secrets: [msg91Authkey],
  },
  async () => {
    const settings = await loadOpsSettings();
    if (settings.waEnabled !== true || settings.notifyRemind === false) {
      logger.info("Reminders off");
      return;
    }
    if (!settings.waTemplateReminder) {
      logger.info("No reminder template configured");
      return;
    }

    const now = new Date();
    // Format YYYY-MM-DD in Kolkata
    const kolkata = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);

    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(now);
    const hour = Number(parts.find((p) => p.type === "hour")?.value || 0);
    const minute = Number(parts.find((p) => p.type === "minute")?.value || 0);
    const nowH = hour + minute / 60;

    // Window: starts in 45–75 minutes
    const targetMin = nowH + 0.75;
    const targetMax = nowH + 1.25;

    const snap = await db
      .collection("bookings")
      .where("date", "==", kolkata)
      .where("status", "==", "confirmed")
      .get();

    const authkey = msg91Authkey.value();
    let sent = 0;

    for (const doc of snap.docs) {
      const b = doc.data();
      if (b.waRemindSent) continue;
      const start = Number(b.startH);
      if (Number.isNaN(start)) continue;
      if (start < targetMin || start > targetMax) continue;
      if (!toWaPhone(b.phone)) continue;

      await trySend({
        authkey,
        settings,
        kind: "notifyRemind",
        phone: b.phone,
        uid: b.uid,
        templateField: "waTemplateReminder",
        flagPath: "waRemindSent",
        docRef: doc.ref,
        // {{1}} name  {{2}} code  {{3}} when  {{4}} table
        bodyValues: [
          b.name || "Guest",
          b.code || "—",
          fmtBookingWhen(b),
          b.table || b.resource || "—",
        ],
      });
      sent++;
    }

    logger.info("bookingReminders done", { date: kolkata, candidates: snap.size, sent });
  }
);


/* ------------------------------------------------------------------ *
 * Public receipt links
 * ------------------------------------------------------------------ */

/**
 * Serves one bill to whoever holds its token. Hosting rewrites /r/** here, so
 * the customer sees a link on the venue's own domain rather than a
 * cloudfunctions.net URL they would reasonably distrust.
 */
exports.receipt = onRequest({ region: REGION, invoker: "public" }, async (req, res) => {
  // Accept /r/<token>, /<token> and ?t=<token>, with or without a trailing
  // slash — the link gets pasted, forwarded and rewritten before it reaches us.
  const token = String(req.query.t || req.path.replace(/^\/(r\/)?/, "") || "")
    .trim()
    .replace(/\/+$/, "")
    .toLowerCase();

  res.set("Cache-Control", "no-store");
  res.set("Content-Type", "text/html; charset=utf-8");

  if (!/^[0-9a-f]{32}$/.test(token)) {
    res.status(404).send(renderGone(VENUE, "That link is not valid."));
    return;
  }

  try {
    const snap = await db
      .collection("bookings")
      .where("receiptToken", "==", token)
      .limit(1)
      .get();

    if (snap.empty) {
      res.status(404).send(renderGone(VENUE, "That bill is no longer available."));
      return;
    }

    const docRef = snap.docs[0].ref;
    const booking = { id: snap.docs[0].id, ...snap.docs[0].data() };

    const expires = booking.receiptExpiresAt;
    if (expires && typeof expires.toMillis === "function" && expires.toMillis() < Date.now()) {
      res.status(410).send(renderGone(VENUE, "This bill link has expired."));
      return;
    }

    // A link preview must never burn a view — WhatsApp fetches the URL to build
    // its card before the customer has touched it.
    const prefetch = isPrefetch(req);
    const settings = await loadOpsSettings();
    const maxViews = Number(settings.receiptMaxViews) || 0;
    const seen = Number(booking.receiptViews) || 0;

    if (!prefetch && maxViews > 0 && seen >= maxViews) {
      res.status(410).send(renderGone(VENUE, "This bill has already been opened."));
      return;
    }

    const orders = await db
      .collection("orders")
      .where("bookingId", "==", booking.id)
      .get()
      .then((s) => s.docs.map((d) => d.data()))
      .catch(() => []);

    if (!prefetch) {
      await docRef.set(
        { receiptViews: FieldValue.increment(1), receiptSeenAt: FieldValue.serverTimestamp() },
        { merge: true }
      );
    }

    res.status(200).send(renderReceipt({ booking, orders, venue: VENUE }));
  } catch (e) {
    logger.error("Receipt link failed", e);
    res.status(500).send(renderGone(VENUE, "We could not load that bill just now."));
  }
});

/**
 * Tab settled → mint a link and WhatsApp the bill to the customer. This is the
 * only automatic message the customer gets after paying, so it carries the
 * total and a link to the itemised bill.
 */
exports.onBookingSettled = onDocumentUpdated(
  {
    document: "bookings/{bookingId}",
    region: REGION,
    secrets: [msg91Authkey],
  },
  async (event) => {
    const before = event.data.before.data() || {};
    const after = event.data.after.data() || {};

    if (before.status === "completed" || after.status !== "completed") return;
    if (after.waReceiptSent) return;
    if (!toWaPhone(after.phone)) {
      logger.info("Settled booking has no usable phone", event.params.bookingId);
      return;
    }

    const settings = await loadOpsSettings();

    // The counter mints the token when it settles the tab, so the link works
    // whether or not this function ever runs. Only fill in a gap here — never
    // overwrite, or a link the customer already holds would stop working.
    let token = after.receiptToken;
    if (!token) {
      const days = Number(settings.receiptLinkDays) || DEFAULT_LINK_DAYS;
      token = mintToken();
      await event.data.after.ref.set(
        {
          receiptToken: token,
          receiptViews: 0,
          receiptExpiresAt: new Date(Date.now() + days * 86400000),
        },
        { merge: true }
      );
    }

    await trySend({
      authkey: msg91Authkey.value(),
      settings,
      kind: "notifyReceipt",
      phone: after.phone,
      uid: after.uid,
      templateField: "waTemplateReceipt",
      flagPath: "waReceiptSent",
      docRef: event.data.after.ref,
      // {{1}} name  {{2}} total  {{3}} table  {{4}} bill link
      bodyValues: [
        after.name || "Guest",
        "Rs " + Math.round(Number(after.total) || 0),
        after.table || after.resource || "—",
        `${SITE_ORIGIN}/r/${token}`,
      ],
    });
  }
);
