import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import type { Schemas } from "@shopware/api-client/store-api-types";
import { formatBasePriceLine, formatPrice, formatWeight } from "./format.js";
import {
  findCategoryByPath,
  mapCategoryTree,
  mapProductDetail,
  mapProductSummary,
  mapReview,
  summarizeRatings,
} from "./mappers.js";

/** Real Store API responses captured from the seeded instance. */
const fixture = JSON.parse(
  readFileSync(new URL("./__fixtures__/store-api.json", import.meta.url), "utf8"),
) as {
  coffee: Schemas["Product"];
  coffeeVariants: Schemas["Product"][];
  accessory: Schemas["Product"];
  soldOutAccessory: Schemas["Product"];
  navigation: Schemas["Category"][];
};

describe("mapProductSummary", () => {
  it("maps a coffee with cheapest variant price, unit price, properties and badge", () => {
    const product = mapProductSummary(fixture.coffee);
    assert.equal(product.name, "Speicherstadt Espresso");
    assert.equal(product.slug, "speicherstadt-espresso");
    assert.equal(product.hasVariants, true);
    assert.equal(product.kind, "coffee");
    assert.equal(
      product.cartItemId,
      fixture.coffeeVariants.find((v) => v.productNumber === "TB-ESP-001-250")?.id,
    );
    assert.deepEqual(product.badges, ["Bestseller"]);
    assert.deepEqual(product.flavor.sort(), ["Nuss", "Schokolade"]);
    assert.equal(product.roastLevel, "dunkel");
    assert.equal(product.acidity, "niedrig");
    assert.deepEqual(product.price, {
      amount: 9.9,
      unitPrice: { amount: 39.6, unit: "kg" },
      content: "250 g",
    });
  });

  it("maps an accessory without unit price", () => {
    const product = mapProductSummary(fixture.accessory);
    assert.equal(product.hasVariants, false);
    assert.equal(product.kind, "accessory");
    assert.equal(product.cartItemId, fixture.accessory.id);
    assert.deepEqual(product.price, { amount: 69 });
    assert.deepEqual(product.badges, []);
    assert.equal(product.available, true);
  });

  it("marks sold-out products as unavailable", () => {
    assert.equal(mapProductSummary(fixture.soldOutAccessory).available, false);
  });
});

describe("mapProductDetail", () => {
  it("orders weight variants by content and derives the taste profile", () => {
    const product = mapProductDetail(fixture.coffee, fixture.coffeeVariants);
    assert.deepEqual(
      product.variants.map((v) => [v.label, v.price.amount, v.price.unitPrice?.amount]),
      [
        ["250 g", 9.9, 39.6],
        ["500 g", 18.5, 37],
        ["1 kg", 34.9, 34.9],
      ],
    );
    assert.equal(product.variants[2]?.price.content, "1 kg");
    assert.deepEqual(product.taste, { acidity: 2, roast: 4 });
    assert.match(product.descriptionHtml, /^<p>Unser Hausespresso/);
    assert.ok(product.brewing.includes("Siebträger"));
  });
});

describe("category tree", () => {
  const tree = mapCategoryTree(fixture.navigation);

  it("builds slugs and paths from category names", () => {
    assert.deepEqual(
      tree.map((c) => [c.name, c.path, c.children.map((child) => child.path)]),
      [
        [
          "Kaffee",
          "/kaffee",
          ["/kaffee/espresso", "/kaffee/filterkaffee", "/kaffee/entkoffeiniert"],
        ],
        ["Probierpakete", "/probierpakete", []],
        ["Zubehör", "/zubehoer", ["/zubehoer/muehlen", "/zubehoer/filter-kannen"]],
      ],
    );
  });

  it("finds categories by path segments", () => {
    assert.equal(findCategoryByPath(tree, ["kaffee", "espresso"])?.name, "Espresso");
    assert.equal(findCategoryByPath(tree, ["zubehoer"])?.name, "Zubehör");
    assert.equal(findCategoryByPath(tree, ["kaffee", "unbekannt"]), undefined);
  });
});

describe("format", () => {
  it("formats prices the German way", () => {
    assert.equal(formatPrice(12.9).replace(/\s/g, " "), "12,90 €");
    assert.equal(
      formatBasePriceLine({
        amount: 12.9,
        unitPrice: { amount: 51.6, unit: "kg" },
        content: "250 g",
      })?.replace(/\s/g, " "),
      "250 g · 51,60 €/kg",
    );
    assert.equal(formatBasePriceLine({ amount: 69 }), undefined);
    assert.equal(formatWeight(0.25), "250 g");
    assert.equal(formatWeight(1), "1 kg");
  });
});

/** Shape of a review as the Store API returns it (captured from the seeded instance). */
const review = {
  id: "7c68a993b469c29b05ffac1547fc9afe",
  productId: "dba59f0abdbd4a0b86ea89cfdf1da848",
  externalUser: "Jana K.",
  title: "Mein Hausespresso",
  content: "Dichte Crema, schön schokoladig und null sauer.",
  points: 5,
  status: true,
  createdAt: "2026-10-12T09:00:00.000+00:00",
  customFields: { tidenbohne_review_brewing: "Siebträger", tidenbohne_review_example: true },
  apiAlias: "product_review",
} as unknown as Schemas["ProductReview"];

describe("reviews", () => {
  it("maps a review with brewing method and example flag", () => {
    assert.deepEqual(mapReview(review), {
      id: review.id,
      name: "Jana K.",
      quote: "Dichte Crema, schön schokoladig und null sauer.",
      rating: 5,
      meta: "Siebträger",
      date: "2026-10-12T09:00:00.000+00:00",
      example: true,
    });
  });

  it("treats reviews without the flag as real customer reviews", () => {
    const real = mapReview({ ...review, customFields: {}, externalUser: undefined });
    assert.equal(real.example, false);
    assert.equal(real.meta, undefined);
    assert.equal(real.name, "Kundin oder Kunde");
  });

  it("summarizes ratings to one decimal, none without reviews", () => {
    assert.deepEqual(summarizeRatings([5, 5, 4]), { average: 4.7, count: 3 });
    assert.equal(summarizeRatings([]), undefined);
  });

  it("adds the rating to the summary only when reviews were loaded", () => {
    assert.equal(mapProductSummary(fixture.coffee).rating, undefined);
    const withReviews = { ...fixture.coffee, productReviews: [review, { ...review, points: 4 }] };
    assert.deepEqual(mapProductSummary(withReviews).rating, { average: 4.5, count: 2 });
  });
});
