const ITEMS = [
  {
    h: "Full-size snooker",
    p: "A 12 ft table with tournament cloth, proper rests and chalk that actually grips. Coaching on request.",
  },
  {
    h: "Aramith pool",
    p: "Two 8 ft tables with Aramith sets, kept level and re-clothed on schedule. Best table in the sector, we think.",
  },
  {
    h: "PlayStation 5",
    p: "Two stations with DualSense controllers, FIFA, Tekken and the current rotation. Booked per station, per hour.",
  },
  {
    h: "Atmosphere lounge",
    p: "Group tables for when you want to sit, eat and talk. Flat hourly rate, free Wi-Fi, no minimum spend.",
  },
  {
    h: "Bowlman kitchen",
    p: "Bowls, momos and sizzling appetizers cooked to order and brought to your table while you play.",
  },
  {
    h: "Open till 2 am",
    p: "Ten in the morning to two at night, every day. Last table start is 1 am — book ahead on weekends.",
  },
];

export function Facilities() {
  return (
    <section className="sec" id="facilities">
      <div className="wrap">
        <p className="eyebrow">What you get</p>
        <h2 className="h-sec">Built for people who take the game seriously</h2>
        <div className="fac-grid">
          {ITEMS.map((f) => (
            <div className="fac" key={f.h}>
              <h3>{f.h}</h3>
              <p>{f.p}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
