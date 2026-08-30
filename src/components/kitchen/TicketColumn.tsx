import type { ReactNode } from "react";

export function TicketColumn({
  title,
  count,
  empty,
  tone = "info",
  children,
}: {
  title: string;
  count: number;
  empty: string;
  /** Colours the column header dot and count pill. */
  tone?: string;
  children: ReactNode;
}) {
  return (
    <section className="kot__col">
      <header className="kot__col-head">
        <span className="row gap-8">
          <span className={`kot__dot kot__dot--${tone}`} aria-hidden="true" />
          {title}
        </span>
        <span className={`kot__count kot__count--${tone}`}>{count}</span>
      </header>
      <div className="kot__list">{count === 0 ? <p className="empty">{empty}</p> : children}</div>
    </section>
  );
}
