import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { HomePage } from "@/pages/HomePage";
import { canSeeAdmin, canSeeKitchen, canSeePrint } from "@/lib/roles";
import { RequireRole } from "@/components/layout/RequireRole";

// Staff surfaces are code-split — a customer never downloads the admin bundle.
const AdminPage = lazy(() => import("@/pages/AdminPage"));
const KitchenPage = lazy(() => import("@/pages/KitchenPage"));
const DashboardPage = lazy(() => import("@/pages/DashboardPage"));
const PrintPage = lazy(() => import("@/pages/PrintPage"));

function Loading() {
  return (
    <div className="gate">
      <p className="muted">Loading…</p>
    </div>
  );
}

const lazyRoute = (node: React.ReactNode) => <Suspense fallback={<Loading />}>{node}</Suspense>;

export const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  {
    path: "/dashboard",
    element: lazyRoute(
      <RequireRole allow={() => true} label="My account">
        <DashboardPage />
      </RequireRole>,
    ),
  },
  {
    path: "/admin",
    element: lazyRoute(
      <RequireRole allow={canSeeAdmin} label="Admin dashboard">
        <AdminPage />
      </RequireRole>,
    ),
  },
  {
    path: "/kitchen",
    element: lazyRoute(
      <RequireRole allow={canSeeKitchen} label="Kitchen board">
        <KitchenPage />
      </RequireRole>,
    ),
  },
  {
    path: "/print",
    element: lazyRoute(
      <RequireRole allow={canSeePrint} label="Print & reports">
        <PrintPage />
      </RequireRole>,
    ),
  },
  { path: "*", element: <HomePage /> },
], {
  future: { v7_relativeSplatPath: true },
});

export function AppRouter() {
  return <RouterProvider router={router} />;
}
