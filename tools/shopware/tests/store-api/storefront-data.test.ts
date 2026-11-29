/**
 * Data the storefront relies on beyond plain Shopware defaults:
 * URL slugs (custom field) and badges (tags).
 */
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import type { ProductRow } from "../../src/products-csv.js";
import { createStoreClient, loadCatalog } from "./helpers.js";

const client = createStoreClient();
let catalog: ProductRow[];

before(async () => {
  catalog = await loadCatalog();
});

describe("storefront data", () => {
  it("resolves a product by its URL slug to the parent product", async () => {
    const { data } = await client.invoke("readProduct post /product", {
      body: {
        filter: [
          {
            type: "equals",
            field: "customFields.tidenbohne_slug",
            value: "speicherstadt-espresso",
          },
          { type: "equals", field: "parentId", value: null },
        ],
        limit: 2,
      },
    });
    assert.deepEqual(
      data.elements.map((p) => p.productNumber),
      ["TB-ESP-001"],
    );
  });

  it("exposes the slug of every product in listings", async () => {
    const { data } = await client.invoke("readProduct post /product", {
      body: { filter: [{ type: "equals", field: "parentId", value: null }], limit: 100 },
    });
    const slugs = data.elements.map(
      // The generated type lacks translated.customFields; the API returns it.
      (p) =>
        (p.translated as unknown as { customFields?: Record<string, string> } | undefined)
          ?.customFields?.tidenbohne_slug,
    );
    assert.deepEqual(slugs.sort(), catalog.map((p) => p.slug).sort());
  });

  it("returns badge tags and filters products by badge", async () => {
    const { data } = await client.invoke("readProduct post /product", {
      body: {
        filter: [
          { type: "equals", field: "tags.name", value: "Bestseller" },
          { type: "equals", field: "parentId", value: null },
        ],
        associations: { tags: {} },
        limit: 20,
      },
    });
    assert.deepEqual(
      data.elements.map((p) => p.productNumber).sort(),
      catalog
        .filter((p) => p.badges.includes("Bestseller"))
        .map((p) => p.productNumber)
        .sort(),
    );
    for (const product of data.elements) {
      assert.ok(product.tags?.some((tag) => tag.name === "Bestseller"));
    }
  });
});
