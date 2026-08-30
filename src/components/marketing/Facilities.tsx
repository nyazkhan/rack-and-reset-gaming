const ITEMS = [
  { i: "◉", h: "Full-size snooker", p: "A 12 ft table with tournament cloth, proper rests and chalk that actually grips. Coaching on request." },
  { i: "◎", h: "Aramith pool", p: "Two 8 ft tables with Aramith sets, kept level and re-clothed on schedule. Best tables in the sector." },
  { i: "▶", h: "PlayStation 5", p: "Two stations with DualSense controllers, FIFA, Tekken and the current rotation. Per station, per hour." },
  { i: "◇", h: "Atmosphere lounge", p: "Group tables for when you want to sit, eat and talk. Flat hourly rate, free Wi-Fi, no minimum spend." },
  { i: "☰", h: "Bowlman kitchen", p: "Bowls, momos and sizzling appetizers cooked to order and brought to your table while you play." },
  { i: "◷", h: "Open till 2 am", p: "Ten in the morning to two at night, every day. Last table start is 1 am — book ahead on weekends." },
];

export function Facilities() {
  return (
    <section className="sec" id="facilities">
      <div className="wrap">
        <div className="sec__head center">
          <span className="eyebrow">What you get</span>
          <h2 className="h-sec">Built for people who take the game seriously</h2>
          <p className="sub">
            Proper equipment, honest hourly pricing and a kitchen that runs as late as the tables.
          </p>
        </div>
        <div className="fac-grid">
          {ITEMS.map((f) => (
            <article className="fac" key={f.h}>
              <div className="fac__ico" aria-hidden="true">{f.i}</div>
              <h3>{f.h}</h3>
              <p>{f.p}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
