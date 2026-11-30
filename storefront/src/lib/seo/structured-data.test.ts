import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ProductDetail } from "@tidenbohne/catalog";
import { breadcrumbJsonLd, productJsonLd, serializeJsonLd, stripHtml } from "./structured-data";

const price = (amount: number) => ({ amount });

const coffee: ProductDetail = {
  id: "p1",
  cartItemId: "v1",
  kind: "coffee",
  productNumber: "TB-1001",
  slug: "speicherstadt-espresso",
  name: "Speicherstadt Espresso",
  flavor: [],
  price: price(9.9),
  available: true,
  hasVariants: true,
  badges: [],
  descriptionHtml: "<p>Kräftig &amp; <strong>schokoladig</strong>.</p>",
  categoryIds: [],
  brewing: [],
  origin: [],
  taste: {},
  variants: [
    { id: "v1", productNumber: "TB-1001.1", label: "250 g", price: price(9.9), available: false },
    { id: "v2", productNumber: "TB-1001.2", label: "1 kg", price: price(32.9), available: true },
  ],
};

describe("productJsonLd", () => {
  it("describes weight variants as one aggregate offer", () => {
    const data = productJsonLd(coffee);
    assert.equal(data["@type"], "Product");
    assert.equal(data.description, "Kräftig & schokoladig.");
    assert.match(String(data.url), /\/produkt\/speicherstadt-espresso$/);
    assert.deepEqual(
      { ...(data.offers as object), url: undefined },
      {
        "@type": "AggregateOffer",
        priceCurrency: "EUR",
        lowPrice: 9.9,
        highPrice: 32.9,
        offerCount: 2,
        availability: "https://schema.org/InStock",
        url: undefined,
      },
    );
  });

  it("uses a single offer for products without variants", () => {
    const data = productJsonLd({ ...coffee, variants: [], available: false, price: price(49) });
    assert.equal((data.offers as Record<string, unknown>)["@type"], "Offer");
    assert.equal((data.offers as Record<string, unknown>).price, 49);
    assert.equal(
      (data.offers as Record<string, unknown>).availability,
      "https://schema.org/OutOfStock",
    );
  });
});

describe("breadcrumbJsonLd", () => {
  it("numbers the items and links all but the current page", () => {
    const data = breadcrumbJsonLd([
      { name: "Startseite", href: "/" },
      { name: "Kaffee", href: "/kaffee" },
      { name: "Speicherstadt Espresso" },
    ]);
    const items = data.itemListElement as Array<Record<string, unknown>>;
    assert.deepEqual(
      items.map((item) => [item.position, item.name, Boolean(item.item)]),
      [
        [1, "Startseite", true],
        [2, "Kaffee", true],
        [3, "Speicherstadt Espresso", false],
      ],
    );
  });
});

describe("serializeJsonLd", () => {
  it("cannot close the surrounding script tag", () => {
    assert.doesNotMatch(serializeJsonLd({ name: "</script><script>alert(1)" }), /<\/script>/);
  });
});

describe("stripHtml", () => {
  it("keeps words apart across paragraphs and decodes entities", () => {
    assert.equal(
      stripHtml("<p>Erste&nbsp;Zeile</p><p>Zweite &quot;Zeile&quot;</p>"),
      'Erste Zeile Zweite "Zeile"',
    );
  });
});
