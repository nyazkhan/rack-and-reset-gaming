import { useCallback, useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button, Card, EmptyState, Skeleton, StatusBadge, TextField, useToast } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useMyOrders } from "@/hooks/useMyOrders";
import { db, isDemo } from "@/services/firebase";
import { demoBookings, demoCustomers } from "@/lib/demoData";
import { cancelBooking, canCancelBooking } from "@/lib/bookings";
import { setCustomerFields, syncCustomerProfile } from "@/lib/customers";
import { dateLabel, fmtH, inr } from "@/lib/formatters";
import { digitsOnly, formatMobile, isValidMobile } from "@/lib/phone";
import { LOYALTY_VISITS_PER_CREDIT } from "@/lib/constants";
import type { Booking, Customer } from "@/types";

const TABS = [
  { id: "bookings", label: "Bookings", icon: "◷" },
  { id: "orders", label: "Orders", icon: "▤" },
  { id: "profile", label: "Profile", icon: "◍" },
];

export function DashboardPage() {
  const { user, phone: verifiedPhone, signOut } = useAuth();
  const { toast, error: toastError } = useToast();
  const orders = useMyOrders(user?.uid);

  const [tab, setTab] = useState("bookings");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [profile, setProfile] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notifyWhatsApp, setNotifyWhatsApp] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  const load = useCallback(async () => {
    if (isDemo()) {
      setBookings(demoBookings());
      setProfile(demoCustomers()[0] ?? null);
      setLoading(false);
      return;
    }
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db(), "bookings"), where("uid", "==", user.uid)),
      );
      setBookings(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking));
      const synced = await syncCustomerProfile(user.uid, {
        email: user.email ?? "",
        name: user.displayName ?? "",
      });
      if (synced) {
        setProfile(synced);
        setName(synced.name || "");
        setPhone(synced.phone || "");
        setNotifyWhatsApp(synced.notifyWhatsApp !== false);
      }
    } catch (e) {
      toastError(e);
    } finally {
      setLoading(false);
    }
  }, [user, toastError]);

  useEffect(() => {
    void load();
  }, [load]);

  const sorted = useMemo(
    () =>
      [...bookings].sort((a, b) =>
        a.date === b.date ? b.startH - a.startH : a.date < b.date ? 1 : -1,
      ),
    [bookings],
  );

  const cancel = useCallback(
    async (b: Booking) => {
      setBusyId(b.id);
      try {
        await cancelBooking(b.id, "customer");
        setBookings((prev) =>
          prev.map((x) => (x.id === b.id ? { ...x, status: "cancelled" } : x)),
        );
        toast("Booking cancelled.", "ok");
      } catch (e) {
        toastError(e);
      } finally {
        setBusyId(null);
      }
    },
    [toast, toastError],
  );

  const saveProfile = useCallback(async () => {
    if (!user) return;
    if (phone && !isValidMobile(phone)) {
      toast("Enter a valid 10-digit mobile number.", "error");
      return;
    }
    setSavingProfile(true);
    try {
      await setCustomerFields(user.uid, {
        name: name.trim(),
        phone: digitsOnly(phone),
        notifyWhatsApp,
      });
      toast("Profile saved.", "ok");
    } catch (e) {
      toastError(e);
    } finally {
      setSavingProfile(false);
    }
  }, [user, name, phone, notifyWhatsApp, toast, toastError]);

  const credits = profile?.loyaltyCredits ?? 0;
  const paidVisits = profile?.paidVisits ?? 0;
  const toNext = LOYALTY_VISITS_PER_CREDIT - (paidVisits % LOYALTY_VISITS_PER_CREDIT);

  return (
    <DashboardLayout title="My account" tabs={TABS} active={tab} onTab={setTab}>
      <div className="acct">
        <div className="section-gap">
          <Card>
            <p className="eyebrow">Signed in</p>
            <p style={{ fontWeight: 700, marginTop: 6 }}>{user?.displayName || name || "Guest"}</p>
            <p className="muted" style={{ fontSize: 13 }}>
              {user?.email}
            </p>
            {user && (
              <Button
                size="sm"
                variant="ghost"
                block
                style={{ marginTop: 14 }}
                onClick={() => void signOut()}
              >
                Sign out
              </Button>
            )}
          </Card>

          <Card className="loyalty">
            <p className="eyebrow">Loyalty</p>
            <p className="loyalty__count">{credits}</p>
            <p className="muted" style={{ fontSize: 13 }}>
              free hour{credits === 1 ? "" : "s"} banked
            </p>
            <div className="loyalty__bar">
              <div
                className="loyalty__fill"
                style={{
                  width: `${((paidVisits % LOYALTY_VISITS_PER_CREDIT) / LOYALTY_VISITS_PER_CREDIT) * 100}%`,
                }}
              />
            </div>
            <p className="field__hint">
              {toNext} more paid visit{toNext === 1 ? "" : "s"} until your next free hour. Ask staff
              to redeem at the counter.
            </p>
          </Card>
        </div>

        <div>
          {tab === "bookings" && (
            <Card>
              <div className="card__head">
                <div>
                  <h2 className="card__title">Your bookings</h2>
                  <p className="card__sub">{sorted.length} total</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => void load()}>
                  Refresh
                </Button>
              </div>

              {loading ? (
                <div className="stack gap-8">
                  <Skeleton h={58} r={12} />
                  <Skeleton h={58} r={12} />
                  <Skeleton h={58} r={12} />
                </div>
              ) : sorted.length === 0 ? (
                <EmptyState icon="◷" message="No bookings yet — your table history will show up here." />
              ) : (
                sorted.map((b) => (
                  <div className="drow" key={b.id}>
                    <div className="drow__main">
                      <b className="num">{b.code || "—"}</b>
                      <div className="drow__meta">
                        {b.table}
                        {b.guests ? ` · ${b.guests} guests` : ""} · {dateLabel(b.date)},{" "}
                        {fmtH(b.startH)}–{fmtH(b.startH + b.hours)} · {inr(b.total)}
                      </div>
                    </div>
                    <div className="row gap-8">
                      <StatusBadge status={b.status} />
                      {canCancelBooking(b) && (
                        <Button
                          size="xs"
                          variant="ghost"
                          disabled={busyId === b.id}
                          onClick={() => void cancel(b)}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </Card>
          )}

          {tab === "orders" && (
            <Card>
              <div className="card__head">
                <div>
                  <h2 className="card__title">Active orders</h2>
                  <p className="card__sub">Live from the kitchen</p>
                </div>
              </div>
              {orders.length === 0 ? (
                <EmptyState icon="▤" message="Nothing cooking right now." />
              ) : (
                orders.map((o) => (
                  <div className="drow" key={o.id}>
                    <div className="drow__main">
                      <b className="num">KOT #{o.kot}</b>
                      <div className="drow__meta">
                        {(o.items || []).map((i) => `${i.qty}× ${i.name}`).join(", ")} ·{" "}
                        {inr(o.amount + o.gst)}
                      </div>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                ))
              )}
            </Card>
          )}

          {tab === "profile" && (
            <Card>
              <div className="card__head">
                <div>
                  <h2 className="card__title">Profile</h2>
                  <p className="card__sub">Used on your bookings and receipts</p>
                </div>
              </div>
              <form
                className="form-grid"
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveProfile();
                }}
              >
                <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} />
                <TextField
                  label="Mobile"
                  type="tel"
                  inputMode="numeric"
                  value={formatMobile(phone)}
                  readOnly={!!verifiedPhone}
                  onChange={(e) => setPhone(digitsOnly(e.target.value))}
                  hint={
                    verifiedPhone
                      ? "This is the number you sign in with, so it can't be changed here."
                      : "Booking confirmations and 'order ready' alerts go here."
                  }
                />
                <label className="row gap-10" style={{ fontSize: 13.5 }}>
                  <input
                    type="checkbox"
                    checked={notifyWhatsApp}
                    onChange={(e) => setNotifyWhatsApp(e.target.checked)}
                  />
                  Send me WhatsApp updates
                </label>
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? "Saving…" : "Save profile"}
                </Button>
              </form>

              {profile && (
                <div style={{ marginTop: 22 }}>
                  <p className="eyebrow">Lifetime</p>
                  <div className="kpis--grid-6" style={{ marginTop: 10 }}>
                    <div className="kpi">
                      <div className="kpi__label">Visits</div>
                      <div className="kpi__value">{profile.visits}</div>
                    </div>
                    <div className="kpi">
                      <div className="kpi__label">Hours</div>
                      <div className="kpi__value">{profile.totalHours}</div>
                    </div>
                    <div className="kpi">
                      <div className="kpi__label">Spend</div>
                      <div className="kpi__value">{inr(profile.totalSpend)}</div>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default DashboardPage;
