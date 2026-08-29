import type { ReactNode } from "react";

export function TicketColumn({
  title,
  count,
  empty,
  children,
}: {
  title: string;
  count: number;
  empty: string;
  children: ReactNode;
}) {
  return (
    <section className="kot__col">
      <header className="kot__col-head">
        <span>{title}</span>
        <span className="kot__count">{count}</span>
      </header>
      <div className="kot__list">{count === 0 ? <p className="empty">{empty}</p> : children}</div>
    </section>
  );
}
