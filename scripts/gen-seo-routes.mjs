/**
 * Generates src/lib/seoRoutes.json and public/sitemap.xml from the activity
 * config, so page metadata and the sitemap can never drift from the routes
 * the app actually renders.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "Rack & Reset Gaming";

// The origin lives in src/lib/constants.ts so the app and the build agree.
const constantsSrc = readFileSync(join(root, "src/lib/constants.ts"), "utf8");
const ORIGIN = constantsSrc.match(/SITE_ORIGIN\s*=\s*"([^"]+)"/)?.[1];
if (!ORIGIN) {
  console.error("seo: SITE_ORIGIN not found in src/lib/constants.ts");
  process.exit(1);
}

// Parse the activity config without a TS toolchain: the fields we need are
// plain string literals.
const src = readFileSync(join(root, "src/lib/activities.ts"), "utf8");
const blocks = src.split(/\n  \{\n/).slice(1);

const field = (block, name) => {
  const m = block.match(new RegExp(`${name}:\\s*\n?\\s*"((?:[^"\\\\]|\\\\.)*)"`));
  return m ? m[1].replace(/\\"/g, '"') : "";
};

const faqPairs = (block) => {
  const m = block.match(/faq:\s*\[([\s\S]*?)\n    \]/);
  if (!m) return [];
  return [...m[1].matchAll(/\{\s*q:\s*"((?:[^"\\]|\\.)*)",\s*a:\s*"((?:[^"\\]|\\.)*)"\s*\}/g)].map((f) => ({
    q: f[1].replace(/\\"/g, '"'),
    a: f[2].replace(/\\"/g, '"'),
  }));
};

const activities = blocks
  .map((b) => ({
    slug: field(b, "slug"),
    name: field(b, "name"),
    resourceType: field(b, "resourceType"),
    title: field(b, "metaTitle"),
    description: field(b, "metaDescription"),
    faq: faqPairs(b),
  }))
  .filter((a) => a.slug);

// Cheapest rate per resource type, read from the same fallback list the app uses.
const rateByType = {};
for (const m of constantsSrc.matchAll(/rate:\s*(\d+),\s*type:\s*"(\w+)"/g)) {
  const [, rate, type] = m;
  rateByType[type] = Math.min(rateByType[type] ?? Infinity, Number(rate));
}

const provider = {
  "@type": "EntertainmentBusiness",
  name: SITE,
  telephone: "+917838329347",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Shop No 2, First Floor, Sai Dham Marg, Tigaon Road, Sector 86",
    addressLocality: "Faridabad",
    addressRegion: "Haryana",
    postalCode: "121007",
    addressCountry: "IN",
  },
};

const activitySchema = (a) => {
  const price = rateByType[a.resourceType];
  const out = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: `${a.name} at ${SITE}`,
      serviceType: a.name,
      areaServed: { "@type": "City", name: "Faridabad" },
      provider,
      ...(price
        ? {
            offers: {
              "@type": "Offer",
              price,
              priceCurrency: "INR",
              priceSpecification: {
                "@type": "UnitPriceSpecification",
                price,
                priceCurrency: "INR",
                unitCode: "HUR",
              },
            },
          }
        : {}),
    },
  ];
  if (a.faq.length) {
    out.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: a.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }
  return out;
};

// Menu schema for /food, from the same seed list the app renders.
const seed = readFileSync(join(root, "src/lib/menuSeed.ts"), "utf8");
const CATEGORY_LABEL = {
  appetizers: "Appetizers", indian: "Indian", mexican: "Mexican",
  asian: "Asian", desserts: "Desserts", beverages: "Beverages",
};
const sections = {};
for (const m of seed.matchAll(/\{\s*n:\s*"((?:[^"\\]|\\.)*)",\s*c:\s*"(\w+)"([^}]*)\}/g)) {
  const [, name, cat, rest] = m;
  const prices = [...rest.matchAll(/p[vc]:\s*(\d+)/g)].map((x) => Number(x[1]));
  if (!prices.length) continue;
  (sections[cat] ??= []).push({
    "@type": "MenuItem",
    name: name.replace(/\\"/g, '"'),
    offers: { "@type": "Offer", price: Math.min(...prices), priceCurrency: "INR" },
  });
}
const menuSchema = {
  "@context": "https://schema.org",
  "@type": "Menu",
  name: "Bowlman kitchen",
  inLanguage: "en-IN",
  hasMenuSection: Object.entries(sections).map(([cat, items]) => ({
    "@type": "MenuSection",
    name: CATEGORY_LABEL[cat] ?? cat,
    hasMenuItem: items,
  })),
};

const reserveSchema = {
  "@context": "https://schema.org",
  "@type": "ReserveAction",
  name: `Book a table at ${SITE}`,
  target: {
    "@type": "EntryPoint",
    urlTemplate: `${ORIGIN}/book`,
    actionPlatform: [
      "https://schema.org/DesktopWebPlatform",
      "https://schema.org/MobileWebPlatform",
    ],
  },
};

const routes = [
  {
    path: "/",
    title: `${SITE} Faridabad | Snooker, Pool, PlayStation & Bowlman — Sector 86`,
    description:
      "Rack & Reset Gaming in Sector 86, Faridabad — book snooker & pool tables, PlayStation consoles, and Bowlman kitchen food. Open daily 10 AM–2 AM. Call +91 78383 29347.",
    h1: "Rack & Reset Gaming — snooker, pool and PlayStation in Sector 86, Faridabad",
    priority: "1.0",
    changefreq: "weekly",
  },
  {
    path: "/book",
    title: `Book a table — snooker, pool, PlayStation or lounge | ${SITE}`,
    description:
      "Book snooker, pool, a PlayStation 5 station or a lounge table at Rack & Reset Gaming, Sector 86, Faridabad. Live availability, from ₹150 per hour, open 10 am – 2 am daily.",
    h1: "Book a table at Rack & Reset Gaming",
    schema: reserveSchema,
    priority: "0.9",
    changefreq: "daily",
  },
  {
    path: "/food",
    title: `Bowlman kitchen menu — Sector 86, Faridabad | ${SITE}`,
    description:
      "The full Bowlman kitchen menu at Rack & Reset Gaming, Sector 86, Faridabad. Momos, bowls, appetizers and fresh drinks, cooked to order and brought to your table. Open 10 am – 2 am.",
    h1: "Bowlman kitchen menu",
    schema: menuSchema,
    priority: "0.8",
    changefreq: "weekly",
  },
  ...activities.map((a) => ({
    path: `/${a.slug}`,
    title: `${a.title} | ${SITE}`,
    description: a.description,
    h1: `${a.name} at ${SITE}, Sector 86 Faridabad`,
    schema: activitySchema(a),
    priority: "0.9",
    changefreq: "weekly",
  })),
];

const withUrls = routes.map((r) => ({ ...r, url: ORIGIN + r.path }));
writeFileSync(join(root, "src/lib/seoRoutes.json"), JSON.stringify(withUrls, null, 2) + "\n");

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${withUrls
  .map(
    (r) => `  <url>
    <loc>${r.url}</loc>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
writeFileSync(join(root, "public/sitemap.xml"), sitemap);

// robots.txt points at the sitemap, so it has to move with the domain too.
writeFileSync(
  join(root, "public/robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`,
);

console.log(`seo: ${routes.length} routes at ${ORIGIN} → seoRoutes.json, sitemap.xml, robots.txt`);
