import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import type { ProductRow } from "../../src/products-csv.js";
import { createStoreClient, loadCatalog } from "./helpers.js";

const client = createStoreClient();
let catalog: ProductRow[];

before(async () => {
  catalog = await loadCatalog();
});

async function search(term: string) {
  const { data } = await client.invoke("searchPage post /search", {
    body: { search: term, limit: 100 },
  });
  return data.elements.map((p) => p.productNumber);
}

const numbersWhere = (predicate: (p: ProductRow) => boolean) =>
  catalog.filter(predicate).map((p) => p.productNumber);

const assertIncludesAll = (actual: string[], expected: string[]) => {
  assert.ok(expected.length > 0, "expectation must not be empty");
  const missing = expected.filter((n) => !actual.includes(n));
  assert.deepEqual(missing, [], `missing in results: ${missing.join(", ")}`);
};

describe("search", () => {
  it("finds products by name", async () => {
    assert.ok((await search("Yirgacheffe")).includes("TB-FIL-001"));
  });

  it("finds products by flavor property (Schokolade)", async () => {
    assertIncludesAll(
      await search("Schokolade"),
      numbersWhere((p) => p.properties.flavor.includes("Schokolade")),
    );
  });

  it("finds products by origin property (Kenia)", async () => {
    assertIncludesAll(
      await search("Kenia"),
      numbersWhere((p) => p.properties.origin.includes("Kenia")),
    );
  });

  it("finds products by brewing method (Siebträger)", async () => {
    assertIncludesAll(
      await search("Siebträger"),
      numbersWhere((p) => p.properties.brewing.includes("Siebträger")),
    );
  });

  it("finds products by synonym keywords (koffeinfrei)", async () => {
    assertIncludesAll(
      await search("koffeinfrei"),
      numbersWhere((p) => p.searchKeywords.includes("koffeinfrei")),
    );
  });

  it("finds products by words from the description", async () => {
    assert.deepEqual(await search("Monsun"), ["TB-ESP-005"]);
  });

  it("ranks products matching all terms first (Espresso Schokolade)", async () => {
    const top = (await search("Espresso Schokolade")).slice(0, 3);
    const both = numbersWhere(
      (p) => p.categoryKeys.includes("espresso") && p.properties.flavor.includes("Schokolade"),
    );
    for (const number of top) assert.ok(both.includes(number), `${number} matches both terms`);
  });

  it("tolerates a typo and a missing umlaut", async () => {
    assert.ok((await search("Schokolde")).includes("TB-ESP-001"));
    assert.ok((await search("Athiopien")).includes("TB-FIL-001"));
  });

  it("does not return unrelated products", async () => {
    const results = await search("Kaffeemühle");
    assert.deepEqual(
      results.sort(),
      numbersWhere((p) => p.categoryKeys.includes("grinders")).sort(),
    );
  });

  it("returns suggestions while typing", async () => {
    const { data } = await client.invoke("searchSuggest post /search-suggest", {
      body: { search: "Espr", limit: 10 },
    });
    assert.ok(data.elements.some((p) => p.productNumber === "TB-ESP-001"));
  });
});
