import { Button, Card, Skeleton } from "@/components/ui";
import { inr } from "@/lib/formatters";
import { MiniTable } from "./MiniTable";
import type { Resource } from "@/types";

const TYPE_LABEL: Record<string, string> = {
  snooker: "Snooker",
  pool: "Pool",
  console: "PlayStation",
  lounge: "Lounge",
};

function TableCard({ r, onBook }: { r: Resource; onBook: (r: Resource) => void }) {
  return (
    <Card variant="interactive" className="tbl">
      <div className="tbl__media">
        <MiniTable />
        <span className="tbl__tag">{TYPE_LABEL[r.type] ?? r.type}</span>
      </div>
      <div className="tbl__body">
        <h3 className="tbl__name">{r.name}</h3>
        <p className="tbl__meta">{r.meta}</p>
      </div>
      <div className="tbl__foot">
        <span className="tbl__rate">
          {inr(r.rate)}
          <span>/hr</span>
        </span>
        <Button size="sm" onClick={() => onBook(r)}>
          {r.cta}
        </Button>
      </div>
    </Card>
  );
}

export function TableCards({
  resources,
  loading,
  onBook,
}: {
  resources: Resource[];
  loading: boolean;
  onBook: (r: Resource) => void;
}) {
  if (loading) {
    return (
      <div className="tables">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} h={280} r={16} />
        ))}
      </div>
    );
  }
  return (
    <div className="tables">
      {resources.map((r) => (
        <TableCard key={r.id} r={r} onBook={onBook} />
      ))}
    </div>
  );
}
