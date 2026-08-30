import { SITE_ORIGIN, VENUE } from "./constants";
import { dateLabel, fmtH, inr } from "./formatters";
import { digitsOnly, isValidMobile } from "./phone";
import type { Bill } from "./bookings";
import type { Booking } from "@/types";

/** "Paid · UPI" / "Pay at counter" — the same wording the printed bill carries. */
export function payLabel(b: Booking): string {
  const label: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card" };
  if (b.paid || b.status === "completed") {
    const how = label[String(b.payMethod)] ?? (b.payMethod === "online" ? "Online" : "");
    return how ? `Paid · ${how}` : "Paid";
  }
  return b.payMethod === "online" ? "Paid online" : "Pay at counter";
}

/**
 * The bill as plain text. WhatsApp links cannot carry an attachment, so on any
 * device without file sharing this *is* the receipt — it has to be itemised
 * and readable on its own, not a one-line total.
 */
export function receiptText(b: Booking, bill: Bill): string {
  const out: string[] = [
    `*${VENUE.name}*`,
    `Bill ${b.code || b.id.slice(0, 6)} · ${dateLabel(b.date)}`,
    `${b.table} · ${fmtH(b.startH)}–${fmtH(b.startH + b.hours)}`,
  ];
  if (b.name && b.name !== "Walk-in") out.push(b.name);
  out.push("");
  for (const l of bill.lines) {
    const qty = l.qty > 1 ? `${l.qty}× ` : "";
    out.push(`${qty}${l.label} — ${inr(l.amount)}`);
  }
  out.push("", `*Total ${inr(bill.total)}*`, payLabel(b));

  const link = receiptLink(b);
  if (link) out.push("", `Your bill: ${link}`);

  out.push("", "Thanks for playing. See you again!");
  return out.join("\n");
}

/** The customer-facing bill page, once the tab has been settled. */
export function receiptLink(b: Booking): string | null {
  return b.receiptToken ? `${SITE_ORIGIN}/r/${b.receiptToken}` : null;
}

/**
 * wa.me deep link. `to` overrides the number on the booking — the counter often
 * only learns the mobile when the customer asks for their bill. Without a valid
 * number WhatsApp opens on the contact chooser instead of a chat.
 */
export function whatsAppLink(b: Booking, text: string, to?: string): string {
  const mobile = digitsOnly(to ?? b.phone ?? "");
  const q = `?text=${encodeURIComponent(text)}`;
  return isValidMobile(mobile) ? `https://wa.me/91${mobile}${q}` : `https://wa.me/${q}`;
}

const W = 760;
const PAD = 48;

/**
 * Draws the receipt onto a canvas so it can be shared as an image. Hand-drawn
 * rather than screenshotting the DOM: the layout is a stack of rows, and a
 * canvas keeps it independent of the page's stylesheet and print rules.
 */
function drawReceipt(b: Booking, bill: Bill): HTMLCanvasElement {
  const disp = (px: number, weight = 700) => `${weight} ${px}px Barlow, 'Public Sans', sans-serif`;
  const body = (px: number, weight = 400) => `${weight} ${px}px 'Public Sans', system-ui, sans-serif`;

  // Height is content-driven: brand block, guest block, one row per line, totals.
  const rowH = 34;
  const height = 300 + bill.lines.length * rowH + 190;

  const c = document.createElement("canvas");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = W * dpr;
  c.height = height * dpr;
  const g = c.getContext("2d");
  if (!g) return c;
  g.scale(dpr, dpr);

  g.fillStyle = "#FFFFFF";
  g.fillRect(0, 0, W, height);
  g.textBaseline = "alphabetic";

  const ink = "#101418";
  const muted = "#6B7280";
  const line = (y: number) => {
    g.strokeStyle = "#E3E6EA";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(PAD, y + 0.5);
    g.lineTo(W - PAD, y + 0.5);
    g.stroke();
  };
  const left = (t: string, y: number, font: string, col = ink) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = "left";
    g.fillText(t, PAD, y);
  };
  const right = (t: string, y: number, font: string, col = ink) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = "right";
    g.fillText(t, W - PAD, y);
  };
  const centre = (t: string, y: number, font: string, col = ink) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = "center";
    g.fillText(t, W / 2, y);
  };

  let y = 74;
  centre(VENUE.name.toUpperCase(), y, disp(30, 800));
  y += 26;
  centre(VENUE.addressShort.toUpperCase(), y, body(13), muted);
  y += 22;
  centre(VENUE.phone, y, body(13), muted);

  y += 30;
  line(y);
  y += 34;

  left(`Bill · ${b.code || b.id.slice(0, 6)}`, y, disp(19, 700));
  right(dateLabel(b.date), y, body(15), muted);
  y += 28;
  left(`${b.name || "Guest"}${b.phone ? ` · ${b.phone}` : ""}`, y, body(15));
  y += 24;
  left(
    `${b.table} · ${fmtH(b.startH)}–${fmtH(b.startH + b.hours)}${b.guests ? ` · ${b.guests} guests` : ""}`,
    y,
    body(14),
    muted,
  );

  y += 22;
  line(y);
  y += 34;

  for (const l of bill.lines) {
    const label = `${l.qty > 1 ? `${l.qty}× ` : ""}${l.label}`;
    // Long dish names must not run under the amount column.
    g.font = body(15);
    let text = label;
    if (g.measureText(text).width > W - PAD * 2 - 130) {
      while (text.length > 4 && g.measureText(text + "…").width > W - PAD * 2 - 130) {
        text = text.slice(0, -1);
      }
      text += "…";
    }
    left(text, y, body(15), l.kind === "discount" ? "#128F5A" : ink);
    right(inr(l.amount), y, body(15, 600), l.kind === "discount" ? "#128F5A" : ink);
    y += rowH;
  }

  y += 4;
  line(y);
  y += 40;
  left("Total", y, disp(24, 800));
  right(inr(bill.total), y, disp(24, 800));

  y += 30;
  left(payLabel(b), y, body(14), muted);

  y += 46;
  line(y - 22);
  centre("Thanks for playing. See you again.", y + 4, body(14), muted);

  return c;
}

/** The receipt as a PNG file, or null if the browser will not give us one. */
export async function receiptFile(b: Booking, bill: Bill): Promise<File | null> {
  try {
    if (document.fonts?.ready) await document.fonts.ready;
    const canvas = drawReceipt(b, bill);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
    if (!blob) return null;
    return new File([blob], `receipt-${b.code || b.id.slice(0, 6)}.png`, { type: "image/png" });
  } catch {
    return null;
  }
}
