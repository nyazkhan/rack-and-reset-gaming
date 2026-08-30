import { useEffect } from "react";
import { SITE_ORIGIN, VENUE } from "@/lib/constants";

const SITE = VENUE.name;
const ORIGIN = SITE_ORIGIN;

export interface PageMetaProps {
  title: string;
  description: string;
  /** Path without the origin, e.g. "/snooker". */
  path: string;
  /** JSON-LD appended alongside the site-wide business schema. */
  schema?: Record<string, unknown> | Record<string, unknown>[];
}

function setTag(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement(selector.startsWith("link") ? "link" : "meta");
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
}

/**
 * Per-route head tags. The prerender step bakes these into static HTML at
 * build time so crawlers and link unfurlers see them without running JS;
 * this hook keeps them correct during client-side navigation.
 */
export function PageMeta({ title, description, path, schema }: PageMetaProps) {
  useEffect(() => {
    const full = title.includes(SITE) ? title : `${title} | ${SITE}`;
    const url = ORIGIN + path;

    document.title = full;
    setTag('meta[name="description"]', { name: "description", content: description });
    setTag('link[rel="canonical"]', { rel: "canonical", href: url });
    setTag('meta[property="og:title"]', { property: "og:title", content: full });
    setTag('meta[property="og:description"]', { property: "og:description", content: description });
    setTag('meta[property="og:url"]', { property: "og:url", content: url });
    setTag('meta[name="twitter:title"]', { name: "twitter:title", content: full });
    setTag('meta[name="twitter:description"]', { name: "twitter:description", content: description });

    // Replace, never append: the prerendered HTML already carries this route's
    // schema tagged the same way, and two copies of the same block is worse
    // for search than none.
    document.head.querySelectorAll("script[data-page-schema]").forEach((el) => el.remove());
    if (!schema) return;

    const tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.dataset.pageSchema = "true";
    tag.textContent = JSON.stringify(schema);
    document.head.appendChild(tag);
    return () => {
      tag.remove();
    };
  }, [title, description, path, schema]);

  return null;
}
