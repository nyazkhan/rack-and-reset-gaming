import type { RateRule, Resource } from "@/types";

/**
 * Canonical public origin. Single source of truth — the SEO generator parses
 * this file for it, so canonicals, OG tags, the sitemap, robots.txt and the
 * JSON-LD schema cannot drift apart. No trailing slash.
 */
export const SITE_ORIGIN = "https://www.rackresetgaming.com";

/**
 * Phone + OTP sign-in.
 *
 * Off because Firebase's SMS Region Policy does not currently allow India, so
 * every +91 number is refused with `OPERATION_NOT_ALLOWED`. The whole flow —
 * provider wiring, OTP entry, resend timer, name capture — is built and stays
 * type-checked behind this flag. Allow India under
 * Authentication → Settings → SMS Region Policy, then flip this to `true`.
 */
export const PHONE_SIGN_IN_ENABLED = false;

/** Founder allowlist — always resolves to admin regardless of roles/{uid}. */
export const ADMIN_EMAILS = ["khannyaz1705@gmail.com", "1994chauhan7@gmail.com"];

export const VENUE = {
  name: "Rack & Reset Gaming",
  shortName: "Rack & Reset",
  phone: "+91 78383 29347",
  phoneHref: "tel:+917838329347",
  whatsapp: "https://wa.me/917838329347",
  address:
    "Shop No 2, First Floor, Sai Dham Marg, Tigaon Road, Sector 86, Faridabad, Haryana 121007",
  addressShort: "Sector 86, Faridabad",
  mapsUrl: "https://maps.google.com/?q=Rack+and+Reset+Gaming+Sector+86+Faridabad",
  hours: "10:00 AM – 2:00 AM, daily",
} as const;

/** Venue clock. Hours run past midnight: 24 = 12 am, 26 = 2 am close. */
export const OPEN_H = 10;
export const CLOSE_H = 26;
export const LAST_START = 25;

export const GST_RATE = 0.05;
/** Free cancellation window, in hours before start. */
export const CANCEL_WINDOW_H = 2;

/**
 * How long a shared bill link stays alive. Mirrored by the `receipt` Cloud
 * Function, which reads settings/ops and falls back to this same number.
 */
export const RECEIPT_LINK_DAYS = 7;
/** Paid visits needed to earn one free-hour loyalty credit. */
export const LOYALTY_VISITS_PER_CREDIT = 10;

export const RESOURCE_TYPES = [
  { id: "snooker", label: "Snooker" },
  { id: "pool", label: "Pool" },
  { id: "console", label: "PlayStation / Console" },
  { id: "lounge", label: "Atmosphere / Lounge" },
] as const;

export const FALLBACK_RESOURCES: Resource[] = [
  { id: "snooker-1", name: "Snooker · Table 1", rate: 300, type: "snooker", meta: "12 ft · full size", cta: "Book this table", minGuests: null, maxGuests: null, minHours: 1, maxHours: 4, sort: 10, status: "active", photoUrl: null },
  { id: "pool-1", name: "Pool · Table 1", rate: 200, type: "pool", meta: "8 ft · Aramith set", cta: "Book this table", minGuests: null, maxGuests: null, minHours: 1, maxHours: 4, sort: 20, status: "active", photoUrl: null },
  { id: "pool-2", name: "Pool · Table 2", rate: 200, type: "pool", meta: "8 ft · Aramith set", cta: "Book this table", minGuests: null, maxGuests: null, minHours: 1, maxHours: 4, sort: 30, status: "active", photoUrl: null },
  { id: "ps-1", name: "PlayStation · Station 1", rate: 150, type: "console", meta: "PS5 · dual sense · per station", cta: "Book this station", minGuests: null, maxGuests: null, minHours: 1, maxHours: 4, sort: 40, status: "active", photoUrl: null },
  { id: "ps-2", name: "PlayStation · Station 2", rate: 150, type: "console", meta: "PS5 · dual sense · per station", cta: "Book this station", minGuests: null, maxGuests: null, minHours: 1, maxHours: 4, sort: 50, status: "active", photoUrl: null },
  { id: "lounge-1", name: "Atmosphere · Lounge 1", rate: 200, type: "lounge", meta: "Group table · flat hourly · Wi-Fi", cta: "Book lounge", minGuests: 2, maxGuests: 8, minHours: 1, maxHours: 4, sort: 60, status: "active", photoUrl: null },
  { id: "lounge-2", name: "Atmosphere · Lounge 2", rate: 200, type: "lounge", meta: "Group table · flat hourly · Wi-Fi", cta: "Book lounge", minGuests: 2, maxGuests: 8, minHours: 1, maxHours: 4, sort: 70, status: "active", photoUrl: null },
];

export const FALLBACK_RATE_RULES: RateRule[] = [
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

export const MENU_CATEGORIES = [
  { id: "appetizers", label: "Appetizers" },
  { id: "indian", label: "Indian" },
  { id: "mexican", label: "Mexican" },
  { id: "asian", label: "Asian" },
  { id: "desserts", label: "Desserts" },
  { id: "beverages", label: "Beverages" },
] as const;
