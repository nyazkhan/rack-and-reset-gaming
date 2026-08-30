/**
 * Build-time prerender.
 *
 * The app is a client-rendered SPA, so every route serves the same
 * index.html — which means crawlers and, more importantly, WhatsApp and
 * Facebook link unfurlers (which never run JavaScript) see the homepage
 * title and description on every URL.
 *
 * This writes a real HTML file per public route with that route's own title,
 * description, canonical, OG tags and JSON-LD baked in. Firebase Hosting
 * serves the file directly and the SPA hydrates over it as usual.
 *
 * Route metadata lives in src/lib/seoRoutes.json, generated from the same
 * activity config the app renders from, so the two cannot drift.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const routesPath = join(root, "src/lib/seoRoutes.json");

if (!existsSync(join(dist, "index.html"))) {
  console.error("prerender: dist/index.html not found — run vite build first.");
  process.exit(1);
}

const shell = readFileSync(join(dist, "index.html"), "utf8");
const routes = JSON.parse(readFileSync(routesPath, "utf8"));

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Replace a tag's content/href rather than appending a duplicate. */
function swap(html, pattern, replacement) {
  return pattern.test(html) ? html.replace(pattern, replacement) : html;
}

let written = 0;

for (const route of routes) {
  const url = route.url;
  let html = shell;

  html = swap(html, /<title>[\s\S]*?<\/title>/, `<title>${esc(route.title)}</title>`);
  html = swap(
    html,
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${esc(route.description)}">`,
  );
  html = swap(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  html = swap(
    html,
    /<meta property="og:url" content="[^"]*">/,
    `<meta property="og:url" content="${url}">`,
  );
  html = swap(
    html,
    /<meta property="og:title" content="[^"]*">/,
    `<meta property="og:title" content="${esc(route.title)}">`,
  );
  html = swap(
    html,
    /<meta property="og:description" content="[^"]*">/,
    `<meta property="og:description" content="${esc(route.description)}">`,
  );
  html = swap(
    html,
    /<meta name="twitter:title" content="[^"]*">/,
    `<meta name="twitter:title" content="${esc(route.title)}">`,
  );
  html = swap(
    html,
    /<meta name="twitter:description" content="[^"]*">/,
    `<meta name="twitter:description" content="${esc(route.description)}">`,
  );

  if (route.schema) {
    html = html.replace(
      "</head>",
      `<script type="application/ld+json" data-page-schema="true">${JSON.stringify(route.schema)}</script>\n</head>`,
    );
  }

  // Crawlers that do run JS still need something before hydration; give them
  // the heading and a link so the page is never an empty shell.
  if (route.h1) {
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root"><div style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"><h1>${esc(route.h1)}</h1><p>${esc(route.description)}</p></div></div>`,
    );
  }

  const outDir = route.path === "/" ? dist : join(dist, route.path);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "index.html"), html, "utf8");
  written++;
}

console.log(`prerender: wrote ${written} route${written === 1 ? "" : "s"}`);
