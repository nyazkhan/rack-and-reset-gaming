import { Link } from "react-router-dom";
import { LogoBadge } from "./Logo";

/** Wordmark. `compact` drops the strapline for tight bars. */
export function Brand({ to = "/", compact }: { to?: string; compact?: boolean }) {
  return (
    <Link to={to} className="brand" aria-label="Rack & Reset Gaming — home">
      <LogoBadge size={compact ? 32 : 38} />
      <span className="brand__text">
        Rack &amp; Reset
        {!compact && <small>Snooker · Pool · Play</small>}
      </span>
    </Link>
  );
}
