import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import type { Schemas } from "@shopware/api-client/store-api-types";
import { formatBasePriceLine, formatPrice, formatWeight } from "./format";
import {
  findCategoryByPath,
  mapCategoryTree,
  mapProductDetail,
  mapProductSummary,
} from "./mappers";

/** Real Store API responses captured from the seeded instance. */
const fixture = JSON.parse(
  readFileSync(join(__dirname, "__fixtures__", "store-api.json"), "utf8"),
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
