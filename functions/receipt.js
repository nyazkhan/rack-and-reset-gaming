/**
 * Public receipt links.
 *
 * A customer has no login, so the bill cannot live behind /print. Instead the
 * booking carries an unguessable token and this module renders a self-contained
 * page for it — no Firestore access from the browser, no auth, nothing to leak
 * beyond the one bill the token names.
 */

const crypto = require("crypto");

const GST_RATE = 0.05;

/** 32 hex chars from a CSPRNG — not guessable, and safe in a URL. */
function mintToken() {
  return crypto.randomBytes(16).toString("hex");
}

/**
 * Link previews fetch the URL before a human ever taps it. If those requests
 * counted as views, a one-time link would be dead on arrival — WhatsApp itself
 * would burn it building the preview card.
 */
function isPrefetch(req) {
  if (req.method === "HEAD") return true;
  const ua = String(req.get("user-agent") || "").toLowerCase();
  return (
    ua.includes("whatsapp") ||
    ua.includes("facebookexternalhit") ||
    ua.includes("telegrambot") ||
    ua.includes("twitterbot") ||
    ua.includes("slackbot") ||
    ua.includes("bot") ||
    ua.includes("preview") ||
    ua.includes("crawler")
  );
}

const inr = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");

/** A minus sign belongs before the rupee symbol, not after it. */
const money = (n) => (n < 0 ? "−" + inr(Math.abs(n)) : inr(n));

/** "Sun, 31 Aug 2026" — the customer should not have to read an ISO date. */
function fmtDate(iso) {
  const d = new Date(String(iso) + "T12:00:00");
  if (Number.isNaN(d.getTime())) return String(iso || "");
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Venue hours run past midnight — 25 renders as "1:00 am". */
function fmtH(h) {
  const n = Number(h) || 0;
  const m = (n % 1) * 60;
  const hh = Math.floor(n) % 24;
  const ap = hh >= 12 ? "pm" : "am";
  const d = hh % 12 || 12;
  return d + (m ? ":30" : ":00") + " " + ap;
}

function payLabel(b) {
  const label = { cash: "Cash", upi: "UPI", card: "Card" };
  if (b.paid || b.status === "completed") {
    const how = label[String(b.payMethod)] || (b.payMethod === "online" ? "Online" : "");
    return how ? `Paid · ${how}` : "Paid";
  }
  return b.payMethod === "online" ? "Paid online" : "Pay at counter";
}

/**
 * Bill lines, mirroring src/lib/bookings.ts billLinesFromBooking — orders win
 * over the legacy booking.food array.
 */
function billFor(b, orders) {
  const lines = [];
  const hours = Number(b.hours) || 0;
  const tableAmt = typeof b.tableAmt === "number" ? b.tableAmt : (Number(b.rate) || 0) * hours;

  if (tableAmt > 0) {
    lines.push({ label: `${b.table || "Table"} · ${hours}h`, qty: 1, amount: tableAmt });
  }
  if (b.discount) {
    lines.push({
      label: (b.discountLabels || []).join(" · ") || "Happy hours discount",
      qty: 1,
      amount: -Math.abs(b.discount),
      discount: true,
    });
  }

  const fromOrders = [];
  for (const o of orders || []) {
    for (const it of o.items || []) {
      fromOrders.push({
        label: it.variant ? `${it.name} · ${it.variant}` : it.name,
        qty: it.qty || 1,
        amount: (it.qty || 1) * (it.price || 0),
      });
    }
  }
  if (fromOrders.length) lines.push(...fromOrders);
  else {
    for (const f of b.food || []) {
      lines.push({ label: f.name, qty: f.qty || 1, amount: (f.qty || 1) * (f.price || 0) });
    }
  }

  const foodAmt =
    typeof b.foodAmt === "number"
      ? b.foodAmt
      : fromOrders.reduce((a, x) => a + x.amount, 0);
  const gst = typeof b.gst === "number" ? b.gst : Math.round(foodAmt * GST_RATE);
  if (gst) lines.push({ label: "GST 5% (food)", qty: 1, amount: gst });

  const total =
    typeof b.total === "number" ? b.total : lines.reduce((a, x) => a + (x.amount || 0), 0);
  return { lines, total };
}

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const SHELL = (title, body) => `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin:0; padding:24px 16px 56px; background:#F4F1EA;
    font:15px/1.5 'Public Sans',system-ui,-apple-system,'Segoe UI',sans-serif; color:#101418; }
  .card { max-width:520px; margin:0 auto; background:#fff; border-radius:14px;
    padding:30px 26px 34px; box-shadow:0 2px 14px rgba(16,20,24,.09); }
  .brand { text-align:center; }
  .brand h1 { font-size:23px; letter-spacing:.06em; margin:0 0 6px; }
  .meta { color:#6B7280; font-size:13px; margin:2px 0; text-align:center; }
  hr { border:0; border-top:1px solid #E3E6EA; margin:20px 0; }
  .who { font-weight:600; }
  .sub { color:#6B7280; font-size:13px; margin:2px 0 0; }
  .row { display:flex; justify-content:space-between; gap:14px; padding:7px 0; }
  .row span:last-child { font-variant-numeric:tabular-nums; white-space:nowrap; }
  .row.off span { color:#128F5A; }
  .grand { font-size:21px; font-weight:800; padding-top:14px; border-top:1px solid #E3E6EA; margin-top:8px; }
  .pay { color:#6B7280; font-size:13px; margin-top:6px; }
  .foot { text-align:center; color:#6B7280; font-size:13px; margin:26px 0 0; }
  .btn { display:block; width:100%; margin-top:22px; padding:14px; border:0; cursor:pointer;
    border-radius:10px; background:#101418; color:#fff; font:inherit; font-weight:700; }
  .note { text-align:center; color:#8A9099; font-size:12px; margin-top:14px; }
  a { color:#0B7A4B; }
  @media print { body { background:#fff; padding:0; } .card { box-shadow:none; } .btn,.note { display:none; } }
</style>
</head><body>${body}</body></html>`;

function renderReceipt({ booking, orders, venue }) {
  const bill = billFor(booking, orders);
  const rows = bill.lines
    .map(
      (l) => `<div class="row${l.discount ? " off" : ""}"><span>${
        l.qty > 1 ? `${l.qty}× ` : ""
      }${esc(l.label)}</span><span>${money(l.amount)}</span></div>`,
    )
    .join("");

  const body = `<div class="card">
  <div class="brand">
    <h1>${esc(venue.name.toUpperCase())}</h1>
    <p class="meta">${esc(venue.addressShort)}</p>
    <p class="meta">${esc(venue.phone)}</p>
  </div>
  <hr>
  <p class="who">Bill · ${esc(booking.code || "—")}</p>
  <p class="sub">${esc(fmtDate(booking.date))} · ${fmtH(booking.startH)}–${fmtH(
    (Number(booking.startH) || 0) + (Number(booking.hours) || 0),
  )}</p>
  <p class="sub">${esc(booking.name || "Guest")} · ${esc(booking.table || "")}</p>
  <hr>
  ${rows}
  <div class="row grand"><span>Total</span><span>${inr(bill.total)}</span></div>
  <p class="pay">${esc(payLabel(booking))}</p>
  <button class="btn" onclick="window.print()">Save or print this bill</button>
  <p class="foot">Thanks for playing. See you again.</p>
</div>`;
  return SHELL(`Bill ${booking.code || ""} · ${venue.name}`, body);
}

function renderGone(venue, reason) {
  const body = `<div class="card">
  <div class="brand"><h1>${esc(venue.name.toUpperCase())}</h1></div>
  <hr>
  <p style="text-align:center">${esc(reason)}</p>
  <p class="foot">Ask at the counter and we will send it again — or call
    <a href="tel:${esc(venue.phone.replace(/\s/g, ""))}">${esc(venue.phone)}</a>.</p>
</div>`;
  return SHELL(`Bill unavailable · ${venue.name}`, body);
}

module.exports = { mintToken, isPrefetch, renderReceipt, renderGone, billFor, payLabel };
