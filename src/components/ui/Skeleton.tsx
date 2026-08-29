export function Skeleton({ h = 16, w = "100%", r }: { h?: number; w?: string | number; r?: number }) {
  return (
    <div
      className="skeleton"
      style={{ height: h, width: w, borderRadius: r ?? undefined }}
      aria-hidden="true"
    />
  );
}

export function SkeletonCards({ n = 3, h = 150 }: { n?: number; h?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <Skeleton key={i} h={h} r={16} />
      ))}
    </>
  );
}
