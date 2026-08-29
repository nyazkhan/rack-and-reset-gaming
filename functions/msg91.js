/**
 * MSG91 WhatsApp helpers (template outbound).
 * Docs: https://docs.msg91.com/whatsapp
 * API:  POST /api/v5/whatsapp/whatsapp-outbound-message/bulk/
 */

const MSG91_WA_URL =
  "https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/";

/** Normalize Indian mobile → 91XXXXXXXXXX (digits only). */
function toWaPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return null;
  let n = digits;
  if (n.length === 10) n = "91" + n;
  if (n.startsWith("0") && n.length === 11) n = "91" + n.slice(1);
  if (n.length < 12) return null;
  return n;
}

/**
 * Build MSG91 template component map: body_1, body_2, …
 * @param {string[]} values
 */
function bodyComponents(values) {
  const components = {};
  (values || []).forEach((value, i) => {
    components[`body_${i + 1}`] = {
      type: "text",
      value: String(value ?? "").slice(0, 1024) || "-",
    };
  });
  return components;
}

/**
 * Send one WhatsApp template message via MSG91.
 * @returns {{ ok: boolean, status: number, body: any, to: string|null }}
 */
async function sendWhatsAppTemplate({
  authkey,
  integratedNumber,
  templateName,
  namespace,
  language = "en",
  toPhone,
  bodyValues = [],
}) {
  const to = toWaPhone(toPhone);
  if (!authkey) throw new Error("MSG91_AUTHKEY missing");
  if (!integratedNumber) throw new Error("WhatsApp integrated number missing");
  if (!templateName) throw new Error("WhatsApp template name missing");
  if (!to) throw new Error("Invalid phone number");

  const payload = {
    integrated_number: String(integratedNumber).replace(/\D/g, ""),
    content_type: "template",
    payload: {
      messaging_product: "whatsapp",
      type: "template",
      template: {
        name: templateName,
        language: { code: language || "en", policy: "deterministic" },
        ...(namespace ? { namespace } : {}),
        to_and_components: [
          {
            to: [to],
            components: bodyComponents(bodyValues),
          },
        ],
      },
    },
  };

  const res = await fetch(MSG91_WA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      authkey,
    },
    body: JSON.stringify(payload),
  });

  let body;
  const text = await res.text();
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text };
  }

  return { ok: res.ok, status: res.status, body, to };
}

module.exports = {
  toWaPhone,
  bodyComponents,
  sendWhatsAppTemplate,
  MSG91_WA_URL,
};
