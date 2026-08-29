import type { ReactNode } from "react";

export function EmptyState({
  icon = "◦",
  message,
  action,
}: {
  icon?: ReactNode;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty__icon" aria-hidden="true">
        {icon}
      </div>
      <p className="empty__msg">{message}</p>
      {action}
    </div>
  );
}
