import { useCallback, useMemo, useState } from "react";
import { Card, DataTable, useToast } from "@/components/ui";
import type { Column } from "@/components/ui";
import { isAdminEmail, setUserRole } from "@/lib/roles";
import { useAuth } from "@/hooks/useAuth";
import type { RoleDoc } from "@/hooks/useAdminData";
import type { Customer, Role } from "@/types";

interface DirectoryRow {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  /** True when the role comes from the founder allowlist and cannot be changed here. */
  locked: boolean;
}

const ROLES: Role[] = ["customer", "kitchen", "staff", "admin"];

/**
 * Merges customers/ (the directory of everyone who ever signed in) with roles/
 * (the sparse set of elevated users).
 */
export function UsersTab({
  customers,
  roles,
}: {
  customers: Customer[];
  roles: RoleDoc[];
}) {
  const { user } = useAuth();
  const { toast, error: toastError } = useToast();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const rows = useMemo<DirectoryRow[]>(() => {
    const roleByUid = new Map(roles.map((r) => [r.id, r.role as Role]));
    const seen = new Set<string>();
    const out: DirectoryRow[] = [];

    for (const c of customers) {
      seen.add(c.id);
      const locked = isAdminEmail(c.email);
      out.push({
        uid: c.id,
        name: c.name || "Guest",
        email: c.email || "",
        phone: c.phone || "",
        role: locked ? "admin" : (roleByUid.get(c.id) ?? "customer"),
        locked,
      });
    }
    // A role can exist without a customer doc (seeded by hand).
    for (const r of roles) {
      if (seen.has(r.id)) continue;
      out.push({
        uid: r.id,
        name: r.name || "—",
        email: r.email || "",
        phone: "",
        role: (r.role as Role) ?? "customer",
        locked: isAdminEmail(r.email),
      });
    }

    const q = search.trim().toLowerCase();
    const filtered = q
      ? out.filter((r) => [r.name, r.email, r.uid].some((v) => v.toLowerCase().includes(q)))
      : out;

    const rank: Record<Role, number> = { admin: 0, staff: 1, kitchen: 2, customer: 3 };
    return filtered.sort((a, b) => rank[a.role] - rank[b.role] || a.name.localeCompare(b.name));
  }, [customers, roles, search]);

  const change = useCallback(
    async (row: DirectoryRow, role: Role) => {
      setBusy(row.uid);
      try {
        await setUserRole(row.uid, role, {
          email: row.email,
          name: row.name,
          updatedBy: user?.uid ?? null,
        });
        toast(`${row.name} is now ${role}.`, "ok");
      } catch (e) {
        toastError(e);
      } finally {
        setBusy(null);
      }
    },
    [user, toast, toastError],
  );

  const columns: Column<DirectoryRow>[] = [
    {
      key: "name",
      header: "User",
      sortBy: (r) => r.name,
      render: (r) => (
        <>
          <b>{r.name}</b>
          <div className="drow__meta">{r.email || r.uid}</div>
        </>
      ),
    },
    { key: "phone", header: "Phone", render: (r) => r.phone || "—" },
    {
      key: "role",
      header: "Role",
      sortBy: (r) => r.role,
      render: (r) =>
        r.locked ? (
          <span className="status status--accent">FOUNDER</span>
        ) : (
          <select
            value={r.role}
            disabled={busy === r.uid}
            aria-label={`Role for ${r.name}`}
            onChange={(e) => void change(r, e.target.value as Role)}
            style={{ width: 140 }}
          >
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        ),
    },
  ];

  return (
    <div className="section-gap">
      <div className="filters">
        <input
          placeholder="Search name, email or uid"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search users"
        />
      </div>
      <Card flush>
        <DataTable rows={rows} columns={columns} rowKey={(r) => r.uid} empty="No users yet." />
      </Card>
      <p className="field__hint">
        Founder accounts are allowlisted in code and always resolve to admin. Everyone else is
        driven by <code>roles/&#123;uid&#125;</code>.
      </p>
    </div>
  );
}
