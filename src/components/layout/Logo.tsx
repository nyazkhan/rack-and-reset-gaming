/**
 * "The House Plaque" identity.
 *
 * Three lockups from one set of tokens:
 *  - LogoBadge   the R&R monogram tile — favicon, app icon, nav, sidebar
 *  - LogoLockup  badge + wordmark — site header, letterhead
 *  - LogoPlaque  the full members'-club plate — footer, receipts, signage
 *
 * The monogram is live text in Playfair Display rather than outlines. That is
 * fine for screen, but a production logo should be converted to paths so it
 * cannot shift if the webfont fails or the foundry reissues the face.
 */

export const BRAND = {
  deep: "#0C271E",
  panel: "#123B2B",
  brass: "#C7B272",
  cream: "#F8F0E8",
  ground: "#F4F1EA",
} as const;

const SERIF = "'Playfair Display', 'Times New Roman', serif";

interface BadgeProps {
  size?: number | string;
  /** Drops the gold hairline — it fills in below about 24px. */
  plain?: boolean;
  className?: string;
  title?: string;
}

export function LogoBadge({ size = 40, plain, className, title }: BadgeProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role={title ? "img" : "presentation"}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect width="64" height="64" rx="15" fill={BRAND.deep} />
      {!plain && (
        <rect
          x="4.5"
          y="4.5"
          width="55"
          height="55"
          rx="11"
          fill="none"
          stroke={BRAND.brass}
          strokeWidth="1.4"
        />
      )}
      <text
        x="32"
        y="43.5"
        textAnchor="middle"
        fontFamily={SERIF}
        fontSize="30"
        fill={BRAND.cream}
        letterSpacing="-0.5"
      >
        R
        <tspan fontStyle="italic" fontSize="27">
          &amp;
        </tspan>
        R
      </text>
    </svg>
  );
}

/** Badge plus wordmark. `tone` picks the text colour for light or dark grounds. */
export function LogoLockup({
  size = 40,
  tone = "ink",
  strapline = true,
}: {
  size?: number;
  tone?: "ink" | "cream";
  strapline?: boolean;
}) {
  const ink = tone === "cream" ? BRAND.cream : "var(--text)";
  const sub = tone === "cream" ? BRAND.brass : "var(--text-secondary)";

  return (
    <span className="logo-lockup">
      <LogoBadge size={size} />
      <span className="logo-lockup__word" style={{ color: ink }}>
        Rack &amp; Reset
        {strapline && (
          <small style={{ color: sub }}>
            {"Snooker · Pool · Play"}
          </small>
        )}
      </span>
    </span>
  );
}

/**
 * The full plate. `mono` renders it as a single-colour engraving, which is what
 * the thermal printer and any brass etching need.
 */
export function LogoPlaque({
  width = 300,
  mono = false,
  className,
}: {
  width?: number | string;
  mono?: boolean;
  className?: string;
}) {
  const bg = mono ? "none" : BRAND.deep;
  const panel = mono ? "none" : BRAND.panel;
  const rule = mono ? "currentColor" : BRAND.brass;
  const ink = mono ? "currentColor" : BRAND.cream;
  const gold = mono ? "currentColor" : BRAND.brass;

  return (
    <svg
      viewBox="0 0 300 208"
      width={width}
      className={className}
      role="img"
      aria-label="Rack & Reset — snooker, pool and play, Sector 86 Faridabad"
    >
      <rect width="300" height="208" rx="16" fill={bg} />
      <rect
        x="14"
        y="14"
        width="272"
        height="180"
        rx="10"
        fill={panel}
        stroke={rule}
        strokeWidth={mono ? 1.6 : 1.2}
      />
      {mono && (
        <rect x="18" y="18" width="264" height="172" rx="7" fill="none" stroke={rule} strokeWidth="0.8" />
      )}

      <text
        x="150"
        y="52"
        textAnchor="middle"
        fontFamily="var(--ui)"
        fontSize="9"
        fontWeight="600"
        letterSpacing="4.6"
        fill={gold}
      >
        SNOOKER · POOL · PLAY
      </text>

      <text
        x="150"
        y="115"
        textAnchor="middle"
        fontFamily={SERIF}
        fontSize="56"
        fill={ink}
        letterSpacing="-1"
      >
        R
        <tspan fontStyle="italic" fontSize="50">
          &amp;
        </tspan>
        R
      </text>

      <line x1="96" y1="132" x2="204" y2="132" stroke={rule} strokeWidth="1.1" />

      <text
        x="150"
        y="158"
        textAnchor="middle"
        fontFamily="var(--ui)"
        fontSize="13"
        fontWeight="700"
        letterSpacing="4.2"
        fill={ink}
      >
        RACK &amp; RESET
      </text>

      <text
        x="150"
        y="177"
        textAnchor="middle"
        fontFamily="var(--ui)"
        fontSize="8.5"
        fontWeight="600"
        letterSpacing="3.2"
        fill={gold}
      >
        SECTOR 86 · FARIDABAD
      </text>
    </svg>
  );
}
