import { useAuth } from "@/hooks/useAuth";

export function DemoBanner() {
  const { demo } = useAuth();
  if (!demo) return null;
  return (
    <div className="demo-bar" role="status">
      Preview mode — showing sample data. Bookings and orders are not saved.
    </div>
  );
}
