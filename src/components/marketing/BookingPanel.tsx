import { useState } from "react";
import { useTheme } from "@/hooks/useTheme";
import { Button, Card } from "@/components/ui";
import { GST_RATE } from "@/lib/constants";
import { dateLabel, fmtH, inr } from "@/lib/formatters";
import { isLounge } from "@/lib/resources";
import {
  BookingSummary,
  DatePicker,
  DurationPicker,
  GuestPicker,
  ResourcePicker,
  SlotPicker,
} from "./BookingControls";
import type { BookingState } from "@/hooks/useBooking";
import type { Resource } from "@/types";

interface Props {
  bk: BookingState;
  resources: Resource[];
  foodTotal: number;
  onSubmit: () => void;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <label className="field__label">{title}</label>
      {children}
    </div>
  );
}

/** side-summary — form on the left, live total pinned on the right. */
function SideSummary({ bk, resources, foodTotal, onSubmit }: Props) {
  const gst = Math.round(foodTotal * GST_RATE);
  return (
    <div className="book--side-summary">
      <Card>
        <Section title="Table or station">
          <ResourcePicker bk={bk} resources={resources} />
        </Section>
        <Section title="Date">
          <DatePicker bk={bk} />
        </Section>
        <Section title="Start time">
          <SlotPicker bk={bk} />
        </Section>
        <div className="row gap-20 wrapf">
          <div>
            <label className="field__label">Duration</label>
            <DurationPicker bk={bk} />
          </div>
          <GuestPicker bk={bk} />
        </div>
      </Card>
      <div className="book__summary">
        <BookingSummary bk={bk} foodTotal={foodTotal} gst={gst} onSubmit={onSubmit} />
      </div>
    </div>
  );
}

/** step-wizard — pick resource, then time, then confirm. */
function StepWizard({ bk, resources, foodTotal, onSubmit }: Props) {
  const [step, setStep] = useState(0);
  const gst = Math.round(foodTotal * GST_RATE);
  const steps = ["Pick a table", "Choose a time", "Confirm"];
  const canNext = step === 0 ? !!bk.resource : step === 1 ? bk.canBook : true;

  return (
    <div className="book--step-wizard">
      <div className="wizard__steps">
        {steps.map((label, i) => (
          <div
            key={label}
            className={`wizard__step${i === step ? " is-on" : ""}${i < step ? " is-done" : ""}`}
          >
            <b>{i < step ? "✓" : i + 1}</b>
            {label}
          </div>
        ))}
      </div>

      <Card>
        {step === 0 && (
          <>
            <Section title="Table or station">
              <ResourcePicker bk={bk} resources={resources} />
            </Section>
            <div className="row gap-20 wrapf">
              <div>
                <label className="field__label">Duration</label>
                <DurationPicker bk={bk} />
              </div>
              <GuestPicker bk={bk} />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <Section title="Date">
              <DatePicker bk={bk} />
            </Section>
            <Section title="Start time">
              <SlotPicker bk={bk} />
            </Section>
            {bk.warning && (
              <p className="field__error" role="alert">
                {bk.warning}
              </p>
            )}
          </>
        )}

        {step === 2 && (
          <BookingSummary bk={bk} foodTotal={foodTotal} gst={gst} onSubmit={onSubmit} />
        )}

        {step < 2 && (
          <div className="wizard__nav">
            {step > 0 && (
              <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
            )}
            <Button block disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
              Continue
            </Button>
          </div>
        )}
        {step === 2 && (
          <Button variant="ghost" block style={{ marginTop: 10 }} onClick={() => setStep(1)}>
            Change time
          </Button>
        )}
      </Card>
    </div>
  );
}

/** inline-accordion — one scrolling page, each step collapsible. */
function InlineAccordion({ bk, resources, foodTotal, onSubmit }: Props) {
  const [open, setOpen] = useState(0);
  const gst = Math.round(foodTotal * GST_RATE);

  const panels = [
    {
      title: "Table or station",
      value: bk.resource ? `${bk.resource.name} · ${inr(bk.resource.rate)}/hr` : "Not picked",
      body: (
        <>
          <ResourcePicker bk={bk} resources={resources} />
          <div className="row gap-20 wrapf" style={{ marginTop: 16 }}>
            <div>
              <label className="field__label">Duration</label>
              <DurationPicker bk={bk} />
            </div>
            <GuestPicker bk={bk} />
          </div>
        </>
      ),
    },
    {
      title: "When",
      value:
        bk.startH === null
          ? "Not picked"
          : `${dateLabel(bk.date)}, ${fmtH(bk.startH)}–${fmtH(bk.startH + bk.hours)}`,
      body: (
        <>
          <DatePicker bk={bk} />
          <div style={{ marginTop: 14 }}>
            <SlotPicker bk={bk} />
          </div>
        </>
      ),
    },
    {
      title: "Review",
      value: inr(bk.charge.amt + foodTotal + gst),
      body: <BookingSummary bk={bk} foodTotal={foodTotal} gst={gst} onSubmit={onSubmit} />,
    },
  ];

  return (
    <div className="book--inline-accordion">
      {panels.map((p, i) => (
        <div className="acc" key={p.title}>
          <button
            className="acc__head"
            onClick={() => setOpen(open === i ? -1 : i)}
            aria-expanded={open === i}
          >
            <span className="row gap-12">
              <span className="acc__num">{i + 1}</span>
              {p.title}
            </span>
            <span className="acc__val">{p.value}</span>
          </button>
          {open === i && <div className="acc__body">{p.body}</div>}
        </div>
      ))}
    </div>
  );
}

export function BookingPanel(props: Props) {
  const { theme } = useTheme();
  const variant = theme.layout.booking;

  return (
    <section className="sec" id="book">
      <div className="wrap">
        <p className="eyebrow">Reserve</p>
        <h2 className="h-sec">Book your table</h2>
        <p className="sub">
          Pick a table, a date and a start time. Pay at the venue.
          {isLounge(props.bk.resource) ? " Lounge tables are charged per hour, not per guest." : ""}
        </p>
        {variant === "step-wizard" ? (
          <StepWizard {...props} />
        ) : variant === "inline-accordion" ? (
          <InlineAccordion {...props} />
        ) : (
          <SideSummary {...props} />
        )}
      </div>
    </section>
  );
}
