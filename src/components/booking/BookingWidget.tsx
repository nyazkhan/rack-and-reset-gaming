import {
  ActivityChips,
  DayStrip,
  DurationChips,
  GuestPicker,
  SlotGroups,
  Step,
  TablePicker,
} from "./BookingPieces";
import { BookingSummary, SummaryBar } from "./BookingSummary";
import { Card } from "@/components/ui";
import type { BookingState } from "@/hooks/useBooking";
import type { Resource } from "@/types";

interface Props {
  bk: BookingState;
  resources: Resource[];
  foodTotal: number;
  onSubmit: () => void;
  /** Activity pages lock the type, so step 1 disappears and the rest renumber. */
  locked?: boolean;
}

/**
 * Activity → day → duration → time. Duration precedes time deliberately: it
 * determines which starts are valid, so no selection can be invalid after the
 * fact and there is nothing to warn about.
 */
export function BookingWidget({ bk, resources, foodTotal, onSubmit, locked }: Props) {
  let n = 0;
  const step = () => ++n;

  return (
    <>
      <div className="book__grid">
        <Card className="book__form">
          {!locked && (
            <Step n={step()} label="What do you want to play?">
              <ActivityChips bk={bk} resources={resources} />
            </Step>
          )}

          <Step n={step()} label="Which day?">
            <DayStrip bk={bk} />
          </Step>

          <Step n={step()} label="How long?">
            <DurationChips bk={bk} />
            <GuestPicker bk={bk} />
          </Step>

          <Step n={step()} label="What time?">
            <SlotGroups bk={bk} />
            <TablePicker bk={bk} />
          </Step>
        </Card>

        <div className="book__summary">
          <BookingSummary bk={bk} foodTotal={foodTotal} onSubmit={onSubmit} />
        </div>
      </div>

      <SummaryBar bk={bk} foodTotal={foodTotal} onSubmit={onSubmit} />
    </>
  );
}
