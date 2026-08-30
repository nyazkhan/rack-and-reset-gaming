import type { ResourceType } from "@/types";

export interface Faq {
  q: string;
  a: string;
}

export interface Feature {
  icon: string;
  title: string;
  body: string;
}

export interface Activity {
  slug: string;
  resourceType: ResourceType;
  /** Nav and breadcrumb label. */
  name: string;
  eyebrow: string;
  heading: string;
  /** Highlighted word in the heading, rendered in the brand gradient. */
  headingAccent?: string;
  blurb: string;
  /** Page <title>; the site name is appended. */
  metaTitle: string;
  metaDescription: string;
  features: Feature[];
  faq: Faq[];
  /** Slugs shown in the "also here" strip. "food" is allowed. */
  related: string[];
  /** Which hero visual to render. */
  media: "cue" | "pong" | "lounge";
}

export const ACTIVITIES: Activity[] = [
  {
    slug: "snooker",
    resourceType: "snooker",
    name: "Snooker",
    eyebrow: "Cue sports",
    heading: "Snooker, played",
    headingAccent: "properly.",
    blurb:
      "One full-size 12 ft table with tournament cloth, proper rests, and chalk that grips. Brushed daily, re-clothed on schedule.",
    metaTitle: "Snooker in Sector 86, Faridabad — book by the hour from ₹300",
    metaDescription:
      "Book a full-size 12 ft snooker table in Sector 86, Faridabad. Tournament cloth, full rest set, table service from the Bowlman kitchen. Open 10 am – 2 am daily.",
    features: [
      { icon: "◉", title: "Tournament cloth", body: "Brushed and ironed daily, re-clothed twice a year. It plays true." },
      { icon: "⌁", title: "Full rest set", body: "Spider, swan and extended rests, with cues from 9 to 10 oz." },
      { icon: "☰", title: "Table service", body: "Order from the Bowlman kitchen without leaving the table." },
    ],
    faq: [
      { q: "Do you rent cues?", a: "Yes — house cues are included in the hourly rate. Ask at the counter if you want a heavier or lighter one." },
      { q: "Can I bring my own cue?", a: "Of course. There's a rack by the table for cases." },
      { q: "Is there a minimum booking?", a: "One hour, in whole hours up to four. Longer sessions are fine — just book two slots or ask staff." },
      { q: "Do you teach beginners?", a: "Coaching is available on request. Call ahead and we'll make sure someone is free." },
    ],
    related: ["pool", "playstation", "food"],
    media: "cue",
  },
  {
    slug: "pool",
    resourceType: "pool",
    name: "Pool",
    eyebrow: "Cue sports",
    heading: "Two Aramith tables,",
    headingAccent: "always level.",
    blurb:
      "8 ft tables with genuine Aramith ball sets, checked for level every week. The busiest tables in the building — book ahead on weekends.",
    metaTitle: "Pool tables in Sector 86, Faridabad — book by the hour from ₹200",
    metaDescription:
      "Two 8 ft pool tables with Aramith sets in Sector 86, Faridabad. Book by the hour from ₹200, open 10 am – 2 am daily. Food and drinks brought to your table.",
    features: [
      { icon: "◎", title: "Aramith sets", body: "The balls professionals use. Cleaned and polished weekly." },
      { icon: "⚖", title: "Checked for level", body: "Both tables are shimmed and checked every week, not once a year." },
      { icon: "◷", title: "Two tables", body: "Bring a group — book both and run your own mini tournament." },
    ],
    faq: [
      { q: "Can I book both tables together?", a: "Yes. Book one, then book the second for the same slot — availability updates as you go." },
      { q: "How many people can play?", a: "There's no limit on spectators. Four playing doubles is the comfortable maximum per table." },
      { q: "Is it cheaper off-peak?", a: "Weekday afternoons between noon and 4 pm are 20% off. The discount is applied automatically." },
      { q: "Do you have a snooker table too?", a: "One full-size 12 ft table — see the snooker page." },
    ],
    related: ["snooker", "playstation", "food"],
    media: "cue",
  },
  {
    slug: "playstation",
    resourceType: "console",
    name: "PlayStation 5",
    eyebrow: "Console gaming",
    heading: "PS5, per station,",
    headingAccent: "per hour.",
    blurb:
      "Two PlayStation 5 stations with DualSense controllers on their own screens. FIFA, Tekken and whatever's in the current rotation.",
    metaTitle: "PlayStation 5 gaming cafe in Sector 86, Faridabad — ₹150 per hour",
    metaDescription:
      "Book a PlayStation 5 station in Sector 86, Faridabad. DualSense controllers, FIFA and Tekken, ₹150 per hour. Open 10 am – 2 am with food and drinks to your seat.",
    features: [
      { icon: "▶", title: "PS5 with DualSense", body: "Two controllers per station, charged and ready." },
      { icon: "▦", title: "Own screen", body: "Each station has its own display and headphones — no sharing." },
      { icon: "☰", title: "Eat while you play", body: "Order from the kitchen and we'll bring it to the station." },
    ],
    faq: [
      { q: "Which games do you have?", a: "FIFA and Tekken are always on. The rest of the library rotates — call ahead if you want something specific." },
      { q: "Can two people play on one station?", a: "Yes. Both controllers come with the station at no extra cost." },
      { q: "Can I bring my own game?", a: "Bring the disc and we'll load it, as long as it's age-appropriate for a shared room." },
      { q: "Is there a time limit?", a: "One to four hours per booking. Extend at the counter if the station is still free." },
    ],
    related: ["pool", "lounge", "food"],
    media: "pong",
  },
  {
    slug: "lounge",
    resourceType: "lounge",
    name: "Atmosphere lounge",
    eyebrow: "Group seating",
    heading: "A table for the",
    headingAccent: "whole group.",
    blurb:
      "Two group tables for when you want to sit, eat and talk rather than play. Flat hourly rate however many of you turn up, free Wi-Fi, no minimum spend.",
    metaTitle: "Lounge & group table booking in Sector 86, Faridabad — ₹200 per hour",
    metaDescription:
      "Book a group table at Rack & Reset Gaming, Sector 86, Faridabad. Flat ₹200 per hour for 2–8 people, free Wi-Fi, full Bowlman kitchen menu. Open 10 am – 2 am.",
    features: [
      { icon: "◇", title: "Seats 2 to 8", body: "Flat hourly rate for the table, not per person." },
      { icon: "≋", title: "Free Wi-Fi", body: "Fast enough to work on, quiet enough to talk over." },
      { icon: "☰", title: "Full menu", body: "Everything from the Bowlman kitchen, no minimum spend." },
    ],
    faq: [
      { q: "Is it charged per person?", a: "No — it's a flat hourly rate for the table, however many of you sit down." },
      { q: "Can we book both lounges together?", a: "Yes, for larger groups. Book one after the other, or call and we'll set it up." },
      { q: "Is there a minimum spend on food?", a: "None. Book the table, order what you want." },
      { q: "Can we play while we're here?", a: "Add a pool table or a PlayStation station to the same visit — book it separately for the hours you want." },
    ],
    related: ["pool", "playstation", "food"],
    media: "lounge",
  },
];

export const activityBySlug = (slug: string): Activity | undefined =>
  ACTIVITIES.find((a) => a.slug === slug);

export const activityByType = (type: ResourceType): Activity | undefined =>
  ACTIVITIES.find((a) => a.resourceType === type);
