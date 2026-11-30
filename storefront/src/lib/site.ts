import type { Metadata } from "next";

/** Public base URL of the storefront (canonical links, sitemap, structured data). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100").replace(
  /\/+$/,
  "",
);

export const SITE_DESCRIPTION =
  "Frisch gerösteter Kaffee aus Hamburg: Espresso, Filterkaffee, Probierpakete und Zubehör, mit KI-Kaufberater.";

export function absoluteUrl(path: string): string {
  return new URL(path, `${SITE_URL}/`).toString();
}

type OpenGraph = NonNullable<Metadata["openGraph"]>;

const BASE_OPEN_GRAPH: OpenGraph = {
  siteName: "Tidenbohne",
  locale: "de_DE",
  type: "website",
  images: [
    {
      url: "/opengraph-image",
      width: 1200,
      height: 630,
      alt: "Tidenbohne – Kaffeerösterei aus Hamburg",
    },
  ],
};

/**
 * Open Graph for a page. Next replaces (does not merge) a parent's openGraph
 * object, so every page that sets its own title passes the shared values too.
 */
export function openGraph(
  page: { title?: string; description?: string; url?: string } = {},
): OpenGraph {
  return { ...BASE_OPEN_GRAPH, ...page };
}
