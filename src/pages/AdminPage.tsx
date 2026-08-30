import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import type { TabDef } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui";
import { OverviewTab } from "@/components/admin/OverviewTab";
import { BookingsTab } from "@/components/admin/BookingsTab";
import { FoodOrdersTab } from "@/components/admin/FoodOrdersTab";
import { FloorTab } from "@/components/admin/FloorTab";
import { CustomersTab } from "@/components/admin/CustomersTab";
import { UsersTab } from "@/components/admin/UsersTab";
import { ResourcesTab } from "@/components/admin/ResourcesTab";
import { MenuTab } from "@/components/admin/MenuTab";
import { OpsTab } from "@/components/admin/OpsTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import {
  useBookingsFeed,
  useCustomersFeed,
  useOrdersFeed,
  useRolesFeed,
} from "@/hooks/useAdminData";
import { activeResources, loadRateRules, loadResources } from "@/lib/resources";
import type { RateRule, Resource } from "@/types";

const TABS: TabDef[] = [
  { id: "overview", label: "Overview", icon: "◔", group: "Analytics" },
  { id: "bookings", label: "Bookings", icon: "◷", group: "Operations" },
  { id: "food", label: "Food orders", icon: "▤", group: "Operations" },
  { id: "floor", label: "Live floor", icon: "▦", group: "Operations" },
  { id: "customers", label: "Customers", icon: "◍", group: "People" },
  { id: "users", label: "Users & roles", icon: "⚿", group: "People" },
  { id: "resources", label: "Resources", icon: "◉", group: "Catalogue" },
  { id: "menu", label: "Menu", icon: "☰", group: "Catalogue" },
  { id: "ops", label: "Ops", icon: "⚒", group: "Business" },
  { id: "settings", label: "Settings", icon: "✦", group: "Business" },
];

const HEADING_SUB: Record<string, string> = {
  overview: "Revenue, occupancy and what sold today",
  bookings: "Every table reservation, past and upcoming",
  food: "Kitchen tickets and their status",
  floor: "What is in play right now",
  customers: "Spend, visits and loyalty across the directory",
  users: "Who can reach the kitchen, staff and admin areas",
  resources: "Tables, stations and the rate rules that price them",
  menu: "Items, prices and what is 86'd",
  ops: "Expenses, shifts and the 30-day profit view",
  settings: "WhatsApp templates, loyalty and branding",
};

export function AdminPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "overview";
  const setTab = (id: string) => setParams(id === "overview" ? {} : { tab: id }, { replace: true });

  const { bookings, error: bookingsError } = useBookingsFeed();
  const { orders } = useOrdersFeed();
  const { customers } = useCustomersFeed();
  const { roles } = useRolesFeed();

  // Resources are edited here, so they load on demand rather than via a listener.
  const [resources, setResources] = useState<Resource[]>([]);
  const [rateRules, setRateRules] = useState<RateRule[]>([]);

  const reloadResources = useCallback(async () => {
    const [res, rules] = await Promise.all([loadResources(), loadRateRules()]);
    setResources(res);
    setRateRules(rules);
  }, []);

  useEffect(() => {
    void reloadResources();
  }, [reloadResources]);

  const bookable = activeResources(resources);

  return (
    <DashboardLayout
      title="Admin"
      tabs={TABS}
      active={tab}
      onTab={setTab}
      heading={TABS.find((t) => t.id === tab)?.label ?? "Overview"}
      headingSub={HEADING_SUB[tab]}
      actions={
        <>
          <Link to="/print?report=day">
            <Button size="sm" variant="ghost">
              Day closing
            </Button>
          </Link>
          <Link to="/print?report=gst">
            <Button size="sm" variant="ghost">
              GST report
            </Button>
          </Link>
        </>
      }
    >
      {bookingsError && (
        <p className="field__error" role="alert" style={{ marginBottom: 14 }}>
          Bookings feed error: {bookingsError}
        </p>
      )}

      {tab === "overview" && <OverviewTab bookings={bookings} orders={orders} />}
      {tab === "bookings" && (
        <BookingsTab bookings={bookings} resources={bookable} rateRules={rateRules} />
      )}
      {tab === "food" && <FoodOrdersTab orders={orders} />}
      {tab === "floor" && <FloorTab bookings={bookings} resources={bookable} />}
      {tab === "customers" && <CustomersTab customers={customers} />}
      {tab === "users" && <UsersTab customers={customers} roles={roles} />}
      {tab === "resources" && (
        <ResourcesTab
          resources={resources}
          rateRules={rateRules}
          onChanged={() => void reloadResources()}
        />
      )}
      {tab === "menu" && <MenuTab />}
      {tab === "ops" && <OpsTab bookings={bookings} />}
      {tab === "settings" && <SettingsTab />}
    </DashboardLayout>
  );
}

export default AdminPage;
