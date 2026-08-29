import { Button, Card } from "@/components/ui";
import { VENUE } from "@/lib/constants";

export function VisitSection() {
  return (
    <section className="sec" id="visit">
      <div className="wrap">
        <p className="eyebrow">Find us</p>
        <h2 className="h-sec">Sector 86, Faridabad</h2>
        <div className="fac-grid">
          <Card>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>Address</h3>
            <p className="sub" style={{ fontSize: 14 }}>
              {VENUE.address}
            </p>
            <div className="row gap-10" style={{ marginTop: 16, flexWrap: "wrap" }}>
              <a href={VENUE.mapsUrl} target="_blank" rel="noreferrer">
                <Button size="sm" variant="ghost">
                  Directions
                </Button>
              </a>
              <a href={VENUE.phoneHref}>
                <Button size="sm" variant="ghost">
                  Call us
                </Button>
              </a>
              <a href={VENUE.whatsapp} target="_blank" rel="noreferrer">
                <Button size="sm" variant="ghost">
                  WhatsApp
                </Button>
              </a>
            </div>
          </Card>
          <Card>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>Hours &amp; house rules</h3>
            <p className="sub" style={{ fontSize: 14 }}>
              Open {VENUE.hours}. Last table start 1:00 am. Free cancellation up to two hours
              before your slot. Walk-ins welcome when tables are free — booking is safer on
              Friday and Saturday nights.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}
