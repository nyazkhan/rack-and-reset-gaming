export type ResourceType = "snooker" | "pool" | "console" | "lounge";
export type ResourceStatus = "active" | "inactive" | "maintenance";

export interface Resource {
  id: string;
  name: string;
  type: ResourceType;
  rate: number;
  meta: string;
  cta: string;
  minGuests: number | null;
  maxGuests: number | null;
  minHours: number;
  maxHours: number;
  sort: number;
  status: ResourceStatus;
  photoUrl: string | null;
}

export type RateRuleKind = "percent" | "flat";

export interface RateRule {
  id: string;
  /** "all" | resource id | resource type */
  scope: string;
  days: number[];
  fromH: number;
  toH: number;
  kind: RateRuleKind;
  value: number;
  label: string;
  active: boolean;
}

export type BookingStatus = "confirmed" | "cancelled" | "completed" | "noshow";
/**
 * "venue" and "online" are the legacy values still present on old bookings.
 * Anything settled at the counter records how it was actually paid.
 */
export type PayMethod = "venue" | "online" | "cash" | "upi" | "card";

export const SETTLE_METHODS = ["cash", "upi", "card"] as const;

export interface FoodLine {
  name: string;
  variant?: string | null;
  qty: number;
  price: number;
  note?: string;
  cat?: string;
}

export interface Booking {
  id: string;
  uid: string | null;
  name: string;
  phone: string;
  email?: string;
  table: string;
  resourceId: string | null;
  date: string;
  startH: number;
  hours: number;
  guests?: number | null;
  rate: number;
  tableAmt: number;
  discount: number;
  discountLabels?: string[];
  foodAmt: number;
  gst: number;
  total: number;
  status: BookingStatus;
  paid?: boolean;
  payMethod?: PayMethod;
  settledAt?: unknown;
  /** Who took the money, for the day-closing report. */
  settledBy?: string | null;
  /** Credential for the public bill link at /r/{token}. */
  receiptToken?: string;
  receiptExpiresAt?: unknown;
  receiptViews?: number;
  food?: FoodLine[];
  code?: string;
  source?: string;
  /** Set when the booking carried a food pre-order. */
  orderId?: string | null;
  kot?: number | null;
  createdAt?: unknown;
  cancelledAt?: unknown;
  cancelReason?: string;
}

export type OrderStatus = "placed" | "preparing" | "ready" | "served" | "cancelled";
export type Station = "kitchen" | "bar";

export interface OrderItem {
  name: string;
  variant: string | null;
  qty: number;
  price: number;
  note: string;
  station: Station;
}

export interface Order {
  id: string;
  bookingId: string | null;
  uid: string | null;
  resourceId: string | null;
  resource: string;
  kot: number;
  items: OrderItem[];
  amount: number;
  gst: number;
  status: OrderStatus;
  date: string;
  placedAt?: unknown;
  readyAt?: unknown;
  servedAt?: unknown;
  station: Station;
  source: string;
}

export type MenuCategory =
  | "appetizers"
  | "indian"
  | "mexican"
  | "asian"
  | "desserts"
  | "beverages";

export interface MenuItem {
  /** name */
  n: string;
  /** category */
  c: MenuCategory | string;
  /** veg price */
  pv?: number;
  /** chicken price */
  pc?: number;
  egg?: boolean;
  /** 86'd — out of stock */
  off?: boolean;
  id?: string;
}

/** Shape of a menu/{id} document in Firestore. */
export interface MenuDoc {
  id: string;
  name: string;
  cat: string;
  pv?: number | null;
  pc?: number | null;
  egg?: boolean;
  /** false = 86'd for today. */
  available?: boolean;
  station?: Station;
}

export interface Customer {
  id: string;
  email: string;
  name: string;
  phone: string;
  visits: number;
  totalSpend: number;
  totalHours: number;
  foodSpend: number;
  favouriteResourceId?: string | null;
  favouriteItem?: string | null;
  firstSeen?: unknown;
  lastSeen?: unknown;
  notes: string;
  banned: boolean;
  membership?: string;
  notifySms?: boolean;
  notifyWhatsApp?: boolean;
  paidVisits?: number;
  loyaltyEarned?: number;
  loyaltyRedeemed?: number;
  loyaltyCredits?: number;
}

export type Role = "customer" | "kitchen" | "staff" | "admin";

export interface CartLine extends FoodLine {
  key: string;
}
