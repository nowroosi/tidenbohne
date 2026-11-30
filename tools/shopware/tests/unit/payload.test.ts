import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { CATEGORY_TREE, flattenCategories, PROPERTY_GROUPS } from "../../src/catalog.js";
import { ids } from "../../src/ids.js";
import { buildSyncOperations, type SeedContext } from "../../src/payload.js";
import { parseProductsCsv } from "../../src/products-csv.js";

const context: SeedContext = {
  salesChannelId: "sales-channel",
  salesChannelLanguageId: "lang-de",
  shippingMethodId: "shipping-method",
  currencyId: "eur",
  taxIdByRate: { 7: "tax-7", 19: "tax-19" },
  languageIds: ["lang-system", "lang-de"],
  searchConfigFields: [
    { id: "sf-de-name", field: "name" },
    { id: "sf-de-properties", field: "properties.name" },
    { id: "sf-de-ean", field: "ean" },
  ],
};

const rows = parseProductsCsv(
  await readFile(new URL("../../data/products.csv", import.meta.url), "utf8"),
);
const operations = buildSyncOperations(context, rows);
const byKey = (key: string) => {
  const operation = operations.find((op) => op.key === key);
  assert.ok(operation, `operation ${key} exists`);
  return operation;
};
type Payload = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const products = byKey("products").payload as Payload[];
const product = (number: string) => products.find((p) => p.productNumber === number)!;

describe("buildSyncOperations", () => {
  it("produces the same IDs on every run (idempotent seed)", () => {
    assert.deepEqual(buildSyncOperations(context, rows), operations);
    assert.equal(ids.product("TB-ESP-001"), ids.product("TB-ESP-001"));
    assert.notEqual(ids.product("TB-ESP-001"), ids.product("TB-ESP-002"));
    assert.match(ids.product("TB-ESP-001"), /^[0-9a-f]{32}$/);
  });

  it("clears many-to-many assignments before upserting products", () => {
    const order = operations.map((op) => op.key);
    assert.ok(order.indexOf("clear-product-properties") < order.indexOf("products"));
    assert.ok(order.indexOf("clear-product-categories") < order.indexOf("products"));
    assert.equal(byKey("clear-product-properties").criteria?.[0]?.value.split("|").length, 40);
  });

  it("builds a consistent category tree", () => {
    const categories = byKey("categories").payload as Payload[];
    const knownIds = new Set(categories.map((c) => c.id));
    assert.equal(categories.length, flattenCategories().length);
    for (const category of categories) {
      if (category.parentId !== null) assert.ok(knownIds.has(category.parentId));
    }
    assert.equal(categories.filter((c) => c.parentId === null).length, 1);
  });

  it("creates coffee as a parent with three weight variants and unit prices", () => {
    const coffee = product("TB-ESP-001");
    assert.equal(coffee.taxId, "tax-7");
    assert.equal(coffee.children.length, 3);
    assert.deepEqual(coffee.variantListingConfig, { displayParent: true });

    const variants = coffee.children.map((child: Payload) => ({
      number: child.productNumber,
      gross: child.price[0].gross,
      purchaseUnit: child.purchaseUnit,
    }));
    assert.deepEqual(variants, [
      { number: "TB-ESP-001-250", gross: 9.9, purchaseUnit: 0.25 },
      { number: "TB-ESP-001-500", gross: 18.5, purchaseUnit: 0.5 },
      { number: "TB-ESP-001-1000", gross: 34.9, purchaseUnit: 1 },
    ]);
    assert.ok(Math.abs(coffee.price[0].net - 9.9 / 1.07) < 1e-9);
  });

  it("creates accessories without variants at 19 % tax", () => {
    const grinder = product("TB-ACC-001");
    assert.equal(grinder.taxId, "tax-19");
    assert.equal(grinder.children, undefined);
    assert.equal(grinder.price[0].gross, 69);
  });

  it("writes German texts into every configured language", () => {
    const coffee = product("TB-ESP-001");
    assert.deepEqual(Object.keys(coffee.translations), ["lang-system", "lang-de"]);
    assert.equal(coffee.translations["lang-de"].name, "Speicherstadt Espresso");
  });

  it("only references defined property options and categories", () => {
    const optionIds = new Set(
      PROPERTY_GROUPS.flatMap((group) =>
        group.options.map((option) => ids.propertyOption(group.key, option)),
      ),
    );
    const categoryIds = new Set(flattenCategories().map((c) => ids.category(c.key)));
    for (const p of products) {
      for (const property of p.properties) assert.ok(optionIds.has(property.id), p.productNumber);
      for (const category of p.categories) assert.ok(categoryIds.has(category.id), p.productNumber);
    }
  });

  it("enables search on properties and switches off unlisted fields", () => {
    const order = operations.map((op) => op.key);
    assert.ok(order.indexOf("search-config") < order.indexOf("products"));
    const fields = byKey("search-config").payload as Payload[];
    assert.deepEqual(
      fields.find((f) => f.id === "sf-de-properties"),
      {
        id: "sf-de-properties",
        searchable: true,
        tokenize: true,
        ranking: 500,
      },
    );
    assert.deepEqual(
      fields.find((f) => f.id === "sf-de-ean"),
      { id: "sf-de-ean", searchable: false },
    );
  });

  it("writes group and option positions into the translations (translated field in 6.7)", () => {
    const groups = byKey("property-groups").payload as Payload[];
    const roast = groups.find((g) => g.translations["lang-de"].name === "Röstgrad")!;
    assert.equal(roast.translations["lang-de"].position, 1);
    assert.deepEqual(
      roast.options.map((o: Payload) => [
        o.translations["lang-de"].name,
        o.translations["lang-de"].position,
      ]),
      [
        ["hell", 1],
        ["mittel", 2],
        ["dunkel", 3],
      ],
    );
  });

  it("sets shipping costs by cart value: 4,90 € below 39 €, free from 39 €", () => {
    const prices = byKey("shipping-prices").payload as Payload[];
    assert.deepEqual(
      prices.map((p) => [p.calculation, p.quantityStart, p.quantityEnd, p.currencyPrice[0].gross]),
      [
        [2, 0, 38.99, 4.9],
        [2, 39, null, 0],
      ],
    );
    const order = operations.map((op) => op.key);
    assert.ok(order.indexOf("clear-shipping-prices") < order.indexOf("shipping-prices"));
  });

  it("stores badges as tags and the URL slug as custom field", () => {
    const coffee = product("TB-ESP-001");
    assert.deepEqual(coffee.tags, [{ id: ids.tag("Bestseller") }]);
    assert.deepEqual(coffee.customFields, { tidenbohne_slug: "speicherstadt-espresso" });
    const order = operations.map((op) => op.key);
    assert.ok(order.indexOf("clear-product-tags") < order.indexOf("products"));
    assert.ok(order.indexOf("tags") < order.indexOf("products"));
  });

  it("passes search keywords from the CSV to the product", () => {
    assert.ok(product("TB-DEC-001").customSearchKeywords.includes("koffeinfrei"));
  });

  it("makes every product visible in the headless sales channel and sets its navigation root", () => {
    for (const p of products) assert.equal(p.visibilities[0].salesChannelId, "sales-channel");
    const salesChannel = byKey("sales-channel").payload[0] as Payload;
    assert.equal(salesChannel.navigationCategoryId, ids.category(CATEGORY_TREE.key));
  });
});
