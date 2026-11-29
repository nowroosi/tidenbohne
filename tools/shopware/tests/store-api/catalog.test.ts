/**
 * Store API tests against the seeded local Shopware instance.
 * Run: pnpm shopware:test (requires pnpm infra:up, pnpm shopware:seed and a filled .env)
 */
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { ids } from "../../src/ids.js";
import type { ProductRow } from "../../src/products-csv.js";
import { createStoreClient, loadCatalog } from "./helpers.js";

const client = createStoreClient();
let catalog: ProductRow[];

before(async () => {
  catalog = await loadCatalog();
});

const listing = (categoryKey: string, body: Record<string, unknown> = {}) =>
  client.invoke("readProductListing post /product-listing/{categoryId}", {
    pathParams: { categoryId: ids.category(categoryKey) },
    body: { limit: 100, ...body },
  });

describe("navigation", () => {
  it("exposes the Tidenbohne category tree as main navigation", async () => {
    const { data } = await client.invoke("readNavigation post /navigation/{activeId}/{rootId}", {
      pathParams: { activeId: "main-navigation", rootId: "main-navigation" },
      body: { depth: 2 },
    });
    const tree = data.map((category) => ({
      name: category.translated?.name,
      children: (category.children ?? []).map((child) => child.translated?.name),
    }));
    assert.deepEqual(tree, [
      { name: "Kaffee", children: ["Espresso", "Filterkaffee", "Entkoffeiniert"] },
      { name: "Probierpakete", children: [] },
      { name: "Zubehör", children: ["Mühlen", "Filter & Kannen"] },
    ]);
  });
});

describe("product listing", () => {
  it("lists every coffee once (variants grouped under their parent)", async () => {
    const { data } = await listing("coffee");
    const expected = catalog.filter((p) =>
      p.categoryKeys.some((key) => ["espresso", "filter-coffee", "decaf"].includes(key)),
    );
    assert.equal(data.total, expected.length);
    assert.deepEqual(
      data.elements.map((p) => p.productNumber).sort(),
      expected.map((p) => p.productNumber).sort(),
    );
  });

  it("filters by property (Röstgrad: hell)", async () => {
    const { data } = await listing("coffee", {
      properties: ids.propertyOption("roastLevel", "hell"),
    });
    const expected = catalog.filter(
      (p) => p.type === "coffee" && p.properties.roastLevel.includes("hell"),
    );
    assert.ok(expected.length > 0);
    assert.deepEqual(
      data.elements.map((p) => p.productNumber).sort(),
      expected.map((p) => p.productNumber).sort(),
    );
  });

  it("combines filters across groups with AND (Herkunft: Äthiopien + Zubereitung: Siebträger)", async () => {
    const { data } = await listing("coffee", {
      properties: [
        ids.propertyOption("origin", "Äthiopien"),
        ids.propertyOption("brewing", "Siebträger"),
      ].join("|"),
    });
    assert.deepEqual(
      data.elements.map((p) => p.productNumber),
      catalog
        .filter(
          (p) =>
            p.type === "coffee" &&
            p.properties.origin.includes("Äthiopien") &&
            p.properties.brewing.includes("Siebträger"),
        )
        .map((p) => p.productNumber),
    );
  });

  it("returns filter aggregations for the property groups", async () => {
    const { data } = await listing("coffee");
    // Generated type says array; the API returns an object keyed by aggregation name.
    const aggregations = data.aggregations as unknown as Record<
      string,
      { entities?: { name: string }[] }
    >;
    const groups = (aggregations.properties?.entities ?? []).map((group) => group.name).sort();
    for (const name of ["Geschmack", "Gewicht", "Herkunft", "Röstgrad", "Säure", "Zubereitung"]) {
      assert.ok(groups.includes(name), `aggregation for ${name}`);
    }
  });

  it("orders filter groups and options as defined in the catalog", async () => {
    const { data } = await listing("coffee");
    type Group = { translated: { name: string }; options: { translated: { name: string } }[] };
    const groups = (data.aggregations as unknown as { properties: { entities: Group[] } })
      .properties.entities;
    const roast = groups.find((g) => g.translated.name === "Röstgrad");
    assert.deepEqual(
      roast?.options.map((o) => o.translated.name),
      ["hell", "mittel", "dunkel"],
    );
    const weight = groups.find((g) => g.translated.name === "Gewicht");
    assert.deepEqual(
      weight?.options.map((o) => o.translated.name),
      ["250 g", "500 g", "1 kg"],
    );
  });

  it("sorts by price ascending", async () => {
    const { data } = await listing("accessories", { order: "price-asc" });
    const prices = data.elements.map((p) => p.calculatedPrice?.totalPrice ?? 0);
    assert.ok(prices.length > 1);
    assert.deepEqual(
      prices,
      [...prices].sort((a, b) => a - b),
    );
  });
});

describe("product detail", () => {
  it("resolves a coffee to its variants with weight configurator and unit price", async () => {
    const coffee = catalog.find((p) => p.productNumber === "TB-ESP-001")!;
    const { data } = await client.invoke("readProductDetail post /product/{productId}", {
      pathParams: { productId: ids.product("TB-ESP-001-500") },
    });

    assert.equal(data.product.parentId, ids.product("TB-ESP-001"));
    assert.equal(data.product.translated?.name, coffee.name);
    assert.equal(data.product.calculatedPrice?.totalPrice, coffee.prices.byWeight?.["500"]);
    // 500 g → price per 1 kg is twice the price
    assert.equal(
      data.product.calculatedPrice?.referencePrice?.price,
      Number(((coffee.prices.byWeight?.["500"] ?? 0) * 2).toFixed(2)),
    );

    const weight = data.configurator?.find((group) => group.translated?.name === "Gewicht");
    assert.deepEqual(
      weight?.options?.map((option) => option.translated?.name),
      ["250 g", "500 g", "1 kg"],
    );
  });

  it("marks out-of-stock products as unavailable", async () => {
    const soldOut = catalog.find((p) => p.stock === 0 && p.type === "accessory")!;
    const { data } = await client.invoke("readProductDetail post /product/{productId}", {
      pathParams: { productId: ids.product(soldOut.productNumber) },
    });
    assert.equal(data.product.available, false);
  });
});
