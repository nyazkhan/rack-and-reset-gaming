/** Indian mobile numbers, normalised for Firebase phone auth. */

export const COUNTRY_CODE = "+91";

/** Strip everything that is not a digit, then drop a leading 91 or 0. */
export function digitsOnly(input: string): string {
  let d = String(input).replace(/\D/g, "");
  if (d.startsWith("91") && d.length > 10) d = d.slice(2);
  if (d.startsWith("0") && d.length > 10) d = d.slice(1);
  return d.slice(0, 10);
}

/** Indian mobiles are 10 digits and start 6–9. */
export const isValidMobile = (input: string): boolean => /^[6-9]\d{9}$/.test(digitsOnly(input));

/** E.164, which is the only format Firebase accepts. */
export const toE164 = (input: string): string => `${COUNTRY_CODE}${digitsOnly(input)}`;

/** 98765 43210 — easier to check digit by digit than an unbroken run. */
export function formatMobile(input: string): string {
  const d = digitsOnly(input);
  return d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d;
}

/** +91 98765 43210, for display back to the customer. */
export const formatE164 = (e164: string): string => {
  const d = digitsOnly(e164);
  return d.length === 10 ? `${COUNTRY_CODE} ${formatMobile(d)}` : e164;
};

export const OTP_LENGTH = 6;
/** Seconds before "Resend code" becomes available. */
export const RESEND_AFTER = 30;
