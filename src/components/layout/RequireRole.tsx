import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button, Card } from "@/components/ui";
import type { Role } from "@/types";

interface Props {
  /** Predicate over the signed-in user's role. */
  allow: (role: Role) => boolean;
  label: string;
  /** Shown on the sign-in gate. Defaults to the staff wording. */
  prompt?: string;
  children: ReactNode;
  /** Rendered instead of the sign-in card when signed out. */
  signInSlot?: ReactNode;
}

/** Route guard. Shows a sign-in prompt when signed out, a denial when wrong role. */
export function RequireRole({ allow, label, prompt, children, signInSlot }: Props) {
  const { user, role, loading, demo } = useAuth();

  if (loading) {
    return (
      <div className="gate">
        <p className="muted">Checking access…</p>
      </div>
    );
  }

  // Demo mode has no auth backend; open the surface so the UI stays previewable.
  if (demo) return <>{children}</>;

  if (!user) {
    return (
      <div className="gate">
        <Card className="gate__card">
          <h1 className="gate__title">{label}</h1>
          <p className="sub" style={{ margin: "0 auto 16px" }}>
            {prompt ?? "Sign in with your staff account to continue."}
          </p>
          {signInSlot ?? (
            <Link to="/">
              <Button block>Go to sign in</Button>
            </Link>
          )}
        </Card>
      </div>
    );
  }

  if (!allow(role)) {
    return (
      <div className="gate">
        <Card className="gate__card">
          <h1 className="gate__title">No access</h1>
          <p className="sub" style={{ margin: "0 auto 16px" }}>
            {user.email} is signed in as <b>{role}</b>, which cannot open {label.toLowerCase()}.
            Ask an admin to change your role.
          </p>
          <Link to="/">
            <Button variant="ghost" block>
              Back to the site
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
