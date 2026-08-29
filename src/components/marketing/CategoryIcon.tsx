const PATHS: Record<string, string[]> = {
  appetizers: [
    "M14 40c0-11 8-18 18-18s18 7 18 18",
    "M10 40h44c0 8-10 13-22 13S10 48 10 40Z",
    "M24 30c2-4 5-6 8-6M32 24c3 0 6 2 8 6",
    "M26 14c0-3 3-3 3-6M36 14c0-3 3-3 3-6",
  ],
  indian: [
    "M10 34h44c0 12-10 19-22 19S10 46 10 34Z",
    "M16 34c2-5 8-8 16-8s14 3 16 8",
    "M26 12c0-3 3-3 3-6M36 12c0-3 3-3 3-6",
  ],
  mexican: [
    "M10 36h44c0 11-10 17-22 17S10 47 10 36Z",
    "M40 28c6-8 12-9 14-8-1 5-5 11-12 12",
    "M44 20c1-3 4-4 6-4",
    "M16 36c3-3 8-5 12-4",
  ],
  asian: ["M10 36h44c0 11-10 17-22 17S10 47 10 36Z", "M18 30 52 8M26 32 56 14"],
  desserts: ["M12 50h40v-8H12ZM14 42 32 16l18 26", "M32 16c0-3 3-3 3-6"],
  beverages: ["M18 14h28l-4 38H22Z", "M20 26h24", "M34 14 44 4", "M25 34h6v6h-6zM33 40h6v6h-6z"],
};

export function CategoryIcon({ category }: { category: string }) {
  const paths = PATHS[category] ?? PATHS.indian!;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
      {category === "desserts" && <circle cx="32" cy="34" r="2.5" />}
    </svg>
  );
}
