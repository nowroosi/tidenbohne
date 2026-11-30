import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { CUSTOM_FIELDS } from "../../src/catalog.js";
import { ids } from "../../src/ids.js";
import { buildSyncOperations, type SeedContext } from "../../src/payload.js";
import { parseProductsCsv } from "../../src/products-csv.js";
import { parseReviews } from "../../src/reviews.js";

const rows = parseProductsCsv(
  await readFile(new URL("../../data/products.csv", import.meta.url), "utf8"),
);
const json = await readFile(new URL("../../data/reviews.json", import.meta.url), "utf8");

const context: SeedContext = {
  salesChannelId: "sales-channel",
  salesChannelLanguageId: "lang-de",
  shippingMethodId: "shipping-method",
  currencyId: "eur",
  taxIdByRate: { 7: "tax-7", 19: "tax-19" },
  languageIds: ["lang-system", "lang-de"],
  searchConfigFields: [],
};

describe("parseReviews", () => {
  it("accepts the shipped example reviews", () => {
    const reviews = parseReviews(json, rows);
    assert.ok(reviews.length >= 50);
    // Coffee and tasting sets only: accessories stay without reviews.
    const types = new Set(
      reviews.map((r) => rows.find((row) => row.productNumber === r.productNumber)?.type),
    );
    assert.deepEqual([...types].sort(), ["bundle", "coffee"]);
  });

  it("rejects unknown products, foreign brewing methods and bad points", () => {
    const bad = JSON.stringify({
      "TB-XXX-999": [],
      "TB-ESP-008": [
        { name: "A", brewing: "Handfilter", points: 6, date: "2026-13-40", title: "t", text: "" },
      ],
    });
    assert.throws(
      () => parseReviews(bad, rows),
      (error: Error) => {
        for (const part of ["unknown product", "brewing", "points", "date", "text is empty"]) {
          assert.match(error.message, new RegExp(part));
        }
        return true;
      },
    );
  });
});

describe("review sync payload", () => {
  const reviews = parseReviews(json, rows);
  const operations = buildSyncOperations(context, rows, reviews);
  const payload = operations.find((op) => op.key === "reviews")!.payload;

  it("comes after the products and keeps stable IDs", () => {
    const order = operations.map((op) => op.key);
    assert.ok(order.indexOf("products") < order.indexOf("reviews"));
    assert.equal(payload[0]?.id, ids.review(reviews[0]!.productNumber, 0));
    assert.equal(new Set(payload.map((p) => p.id)).size, payload.length);
  });

  it("publishes every review flagged as example, with the brewing method", () => {
    for (const review of payload) {
      assert.equal(review.status, true);
      assert.equal(review.languageId, "lang-de");
      const fields = review.customFields as Record<string, unknown>;
      assert.equal(fields[CUSTOM_FIELDS.reviewExample], true);
      assert.equal(typeof fields[CUSTOM_FIELDS.reviewBrewing], "string");
    }
  });
});
