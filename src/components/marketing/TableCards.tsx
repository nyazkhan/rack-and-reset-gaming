import { useTheme } from "@/hooks/useTheme";
import { Button, Card, SkeletonCards } from "@/components/ui";
import { inr } from "@/lib/formatters";
import { MiniTable } from "./MiniTable";
import type { Resource } from "@/types";

interface Props {
  resources: Resource[];
  loading: boolean;
  onBook: (r: Resource) => void;
}

function TableCard({ r, onBook }: { r: Resource; onBook: (r: Resource) => void }) {
  return (
    <Card variant="interactive" className="tbl">
      <MiniTable />
      <div>
        <div className="tbl__name">{r.name}</div>
        <div className="tbl__meta">{r.meta}</div>
      </div>
      <div className="spread">
        <span className="tbl__rate">
          {inr(r.rate)}
          <span> /hr</span>
        </span>
        <Button size="sm" onClick={() => onBook(r)}>
          {r.cta}
        </Button>
      </div>
    </Card>
  );
}

/** grid-3 · carousel · list-rows — same cards, three arrangements. */
export function TableCards({ resources, loading, onBook }: Props) {
  const { theme } = useTheme();
  const variant = theme.layout.tableCards;

  if (loading) {
    return (
      <div className="tables--grid-3">
        <SkeletonCards n={3} h={220} />
      </div>
    );
  }

  const cards = resources.map((r) => <TableCard key={r.id} r={r} onBook={onBook} />);

  if (variant === "carousel") {
    return (
      <div className="tables--carousel">
        <div className="scroll-x">{cards}</div>
      </div>
    );
  }

  return <div className={`tables--${variant}`}>{cards}</div>;
}
