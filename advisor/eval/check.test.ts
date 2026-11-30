import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AdvisorResponse, ProductSummary } from "@tidenbohne/catalog";
import { check, type ProductFacts } from "./check.js";

const fact = (id: string, extra: Partial<ProductFacts> = {}): ProductFacts => ({
  id,
  slug: id,
  kind: "coffee",
  price: 9.9,
  available: true,
  decaf: false,
  roast_level: "mittel",
  acidity: "niedrig",
  brewing: ["French Press"],
  origin: ["Brasilien"],
  ...extra,
});
const rec = (id: string) => ({ product: { id, name: id } as ProductSummary });
const facts = new Map([
  ["a", fact("a")],
  ["b", fact("b", { price: 19.9, brewing: ["Handfilter"], available: false })],
]);

describe("eval check", () => {
  it("passes a matching answer", () => {
    const response: AdvisorResponse = { reply: "Probier a.", recommendations: [rec("a")] };
    assert.deepEqual(
      check(
        {
          id: "x",
          question: "q",
          expect: { noMatch: false, maxPrice: 15, brewing: ["French Press"] },
        },
        response,
        facts,
      ),
      [],
    );
  });

  it("reports every violated rule", () => {
    const response: AdvisorResponse = {
      reply: "Hier ☕",
      recommendations: [rec("b"), rec("ghost")],
    };
    const problems = check(
      { id: "x", question: "q", expect: { maxPrice: 15, brewing: ["French Press"] } },
      response,
      facts,
    );
    assert.deepEqual(problems, [
      "emoji in reply",
      "b: sold out",
      "b: 19.9 € > 15 €",
      "b: not for French Press",
      "ghost: not in the catalog",
    ]);
  });

  it("requires an honest no-match where expected", () => {
    const withProduct: AdvisorResponse = { reply: "Nimm a.", recommendations: [rec("a")] };
    const honest: AdvisorResponse = {
      reply: "Tee führen wir nicht.",
      recommendations: [],
      noMatch: { alternatives: [] },
    };
    assert.deepEqual(
      check({ id: "x", question: "Tee?", expect: { noMatch: true } }, withProduct, facts),
      ["expected an honest no-match"],
    );
    assert.deepEqual(
      check({ id: "x", question: "Tee?", expect: { noMatch: true } }, honest, facts),
      [],
    );
  });
});
