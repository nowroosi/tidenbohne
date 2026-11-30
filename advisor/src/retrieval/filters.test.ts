import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mergeFilters, NO_FILTERS, parsePriceHints } from "./filters.js";

describe("parsePriceHints", () => {
  it("reads upper limits in common German phrasings", () => {
    assert.equal(parsePriceHints("Milder Kaffee unter 15 €").maxPrice, 15);
    assert.equal(parsePriceHints("bis 12,50 Euro bitte").maxPrice, 12.5);
    assert.equal(parsePriceHints("höchstens 20€").maxPrice, 20);
    assert.equal(parsePriceHints("nicht mehr als 9.90 EUR").maxPrice, 9.9);
  });

  it("reads lower limits only with a currency", () => {
    assert.equal(parsePriceHints("etwas ab 30 € als Geschenk").minPrice, 30);
    assert.equal(parsePriceHints("ab 2 Personen").minPrice, null);
  });

  it("does not take weights or amounts for prices", () => {
    assert.deepEqual(parsePriceHints("unter 250 g bitte"), { maxPrice: null, minPrice: null });
    assert.deepEqual(parsePriceHints("bis 6 Tassen"), { maxPrice: null, minPrice: null });
    assert.deepEqual(parsePriceHints("Espresso für meinen Siebträger"), {
      maxPrice: null,
      minPrice: null,
    });
  });
});

describe("mergeFilters", () => {
  it("prefers deterministic price hints over the LLM", () => {
    const merged = mergeFilters(
      { ...NO_FILTERS, maxPrice: 150, brewing: ["French Press"] },
      "unter 15 €",
    );
    assert.equal(merged.maxPrice, 15);
    assert.deepEqual(merged.brewing, ["French Press"]);
  });

  it("keeps the LLM value when the question has no price", () => {
    assert.equal(mergeFilters({ ...NO_FILTERS, maxPrice: 20 }, "günstiger Kaffee").maxPrice, 20);
  });
});
