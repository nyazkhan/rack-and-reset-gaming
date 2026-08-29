/** The CSS-drawn table illustration used on resource cards. */
export function MiniTable({ className = "" }: { className?: string }) {
  return (
    <div className={`tbl__mini ${className}`} aria-hidden="true">
      <div className="tbl__felt">
        <span className="tbl__pk tl" />
        <span className="tbl__pk tr" />
        <span className="tbl__pk bl" />
        <span className="tbl__pk br" />
        <span className="tbl__pk tm" />
        <span className="tbl__pk bm" />
        <span className="tbl__baulk" />
        <span className="tbl__dee" />
        <span className="tbl__spot" />
      </div>
    </div>
  );
}
