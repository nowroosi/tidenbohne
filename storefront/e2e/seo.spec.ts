import { expect, test } from "@playwright/test";

// Server-rendered HTML only, no browser needed: run once.
test.skip(({ isMobile }) => isMobile, "same HTML on every device");

const jsonLd = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1] ?? "{}") as Record<string, unknown>,
  );

test("product page: canonical, share image and Product + Breadcrumb data", async ({ request }) => {
  const html = await (await request.get("/produkt/speicherstadt-espresso")).text();
  expect(html).toMatch(/<link rel="canonical" href="[^"]*\/produkt\/speicherstadt-espresso"/);
  expect(html).toMatch(/<meta property="og:image" content="[^"]*\/opengraph-image"/);
  expect(html).toContain("<title>Speicherstadt Espresso · Tidenbohne</title>");

  const data = jsonLd(html);
  const product = data.find((d) => d["@type"] === "Product");
  expect(product).toMatchObject({
    name: "Speicherstadt Espresso",
    brand: { name: "Tidenbohne" },
    offers: { "@type": "AggregateOffer", priceCurrency: "EUR" },
  });
  expect(data.some((d) => d["@type"] === "BreadcrumbList")).toBe(true);
  // The reviews are labeled examples: no star data for search engines.
  expect(product).not.toHaveProperty("aggregateRating");
  expect(product).not.toHaveProperty("review");
});

test("filtered category points to the plain category URL", async ({ request }) => {
  const html = await (await request.get("/kaffee/espresso?roestgrad=dunkel&seite=2")).text();
  expect(html).toMatch(/<link rel="canonical" href="[^"]*\/kaffee\/espresso"\/>/);
});

test("home page has WebSite data with search", async ({ request }) => {
  const website = jsonLd(await (await request.get("/")).text()).find(
    (d) => d["@type"] === "WebSite",
  );
  expect(JSON.stringify(website)).toContain("/suche?q={search_term_string}");
});

test("robots.txt and sitemap", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /kasse");
  expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toMatch(/<loc>[^<]*\/produkt\/speicherstadt-espresso<\/loc>/);
  expect(sitemap).toMatch(/<loc>[^<]*\/kaffee\/espresso<\/loc>/);
  expect(sitemap).not.toContain("/kasse");
});
