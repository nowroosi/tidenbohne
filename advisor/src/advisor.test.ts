import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ProductSummary } from "@tidenbohne/catalog";
import { advise, trimHistory, type AdvisorDeps } from "./advisor.js";
import type { AdvisorLlm, ExtractedQuery, LlmAnswer } from "./llm/types.js";
import { NO_FILTERS, type SearchFilters } from "./retrieval/filters.js";
import type { Candidate } from "./retrieval/search.js";

function candidate(name: string, price: number, extra: Partial<ProductSummary> = {}): Candidate {
  const summary: ProductSummary = {
    id: `id-${name}`,
    cartItemId: `cart-${name}`,
    kind: "coffee",
    productNumber: name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    name,
    flavor: ["Schokolade"],
    price: { amount: price, unitPrice: { amount: price * 4, unit: "kg" }, content: "250 g" },
    available: true,
    hasVariants: true,
    badges: [],
    ...extra,
  };
  return {
    summary,
    document: `${name}. Kaffee.`,
    decaf: false,
    brewing: ["French Press"],
    origin: ["Brasilien"],
    score: 0.9,
  };
}

/** Intl puts a no-break space before "€"; compare with plain spaces. */
const plain = (value: unknown) => JSON.parse(JSON.stringify(value).replace(/\u00a0|\u202f/g, " "));

const FACETS = {
  brewing: ["French Press"],
  roastLevel: ["hell"],
  acidity: ["niedrig"],
  origin: ["Brasilien"],
};

function setup(options: {
  extracted?: Partial<ExtractedQuery>;
  answer: LlmAnswer;
  candidates?: Candidate[];
  relaxed?: Candidate[];
}) {
  const searches: Array<{ filters: SearchFilters; limit: number }> = [];
  const answerInputs: Array<Parameters<AdvisorLlm["answer"]>[0]> = [];
  const llm: AdvisorLlm = {
    async extractQuery() {
      return {
        filters: NO_FILTERS,
        searchQuery: "milder Kaffee",
        offTopic: false,
        ...options.extracted,
      };
    },
    async answer(input) {
      answerInputs.push(input);
      return options.answer;
    },
  };
  const deps: AdvisorDeps = {
    llm,
    facets: async () => FACETS,
    embedQuery: async () => [0.1, 0.2],
    search: async (_vector, filters, limit) => {
      searches.push({ filters, limit });
      return searches.length === 1 ? (options.candidates ?? []) : (options.relaxed ?? []);
    },
  };
  return { deps, searches, answerInputs };
}

describe("advise", () => {
  it("returns only products that were actually found, in the model's order", async () => {
    const { deps, answerInputs } = setup({
      candidates: [candidate("Alster Filter", 9.5), candidate("Brasilien Cerrado", 9.9)],
      answer: {
        reply: "Probier Brasilien Cerrado und Alster Filter.",
        productKeys: ["P2", "P1"],
        why: "Beide sind mild.",
        noMatch: false,
      },
    });
    const response = await advise({ message: "milder Kaffee", history: [] }, deps);
    assert.deepEqual(
      response.recommendations.map((r) => r.product.name),
      ["Brasilien Cerrado", "Alster Filter"],
    );
    assert.equal(response.why, "Beide sind mild.");
    assert.equal(response.noMatch, undefined);
    // The model sees short keys and formatted prices, not internal IDs.
    assert.equal(answerInputs[0]?.products[0]?.key, "P1");
    assert.equal(plain(answerInputs[0]?.products[0]?.price), "ab 9,50 €");
    assert.doesNotMatch(JSON.stringify(answerInputs[0]?.products), /id-Alster/);
  });

  it("drops invented or repeated keys and caps at three recommendations", async () => {
    const found = ["A", "B", "C", "D"].map((n, i) => candidate(n, 10 + i));
    const { deps } = setup({
      candidates: found,
      answer: {
        reply: "…",
        productKeys: ["P9", "P1", "P1", "P2", "P3", "P4"],
        why: "…",
        noMatch: false,
      },
    });
    const response = await advise({ message: "x", history: [] }, deps);
    assert.deepEqual(
      response.recommendations.map((r) => r.product.name),
      ["A", "B", "C"],
    );
  });

  it("turns a recommendation without any valid product into an honest no-match", async () => {
    const { deps } = setup({
      candidates: [candidate("Alster Filter", 9.5)],
      relaxed: [candidate("Moin Espresso", 8.9)],
      answer: {
        reply: "Nimm den Supermarkt-Kaffee XY!",
        productKeys: ["P7"],
        why: "",
        noMatch: false,
      },
    });
    const response = await advise({ message: "x", history: [] }, deps);
    assert.equal(response.recommendations.length, 0);
    assert.doesNotMatch(response.reply, /XY/);
    assert.deepEqual(plain(response.noMatch?.alternatives), [
      { label: "Moin Espresso · ab 8,90 €", href: "/produkt/moin-espresso" },
    ]);
  });

  it("applies deterministic price hints and relaxes filters for alternatives", async () => {
    const { deps, searches } = setup({
      extracted: {
        filters: { ...NO_FILTERS, maxPrice: 300, decaf: true, brewing: ["French Press"] },
      },
      relaxed: [candidate("Ebbe Decaf Filter", 11.5)],
      answer: {
        reply: "Unter 3 € haben wir leider nichts.",
        productKeys: [],
        why: "",
        noMatch: true,
      },
    });
    const response = await advise({ message: "Entkoffeiniert unter 3 €", history: [] }, deps);
    assert.equal(searches[0]?.filters.maxPrice, 3);
    assert.deepEqual(searches[1]?.filters, { ...NO_FILTERS, decaf: true });
    assert.equal(response.reply, "Unter 3 € haben wir leider nichts.");
    assert.equal(response.noMatch?.alternatives.length, 1);
  });

  it("does not search for off-topic questions and offers the shop's sections", async () => {
    const { deps, searches, answerInputs } = setup({
      extracted: { offTopic: true },
      answer: {
        reply: "Tee führen wir nicht, aber Kaffee für jede Zubereitung.",
        productKeys: [],
        why: "",
        noMatch: true,
      },
    });
    const response = await advise({ message: "Habt ihr Tee?", history: [] }, deps);
    assert.equal(searches.length, 0);
    assert.equal(answerInputs[0]?.offTopic, true);
    assert.equal(response.noMatch?.alternatives[0]?.href, "/kaffee");
  });
});

describe("trimHistory", () => {
  it("keeps the last six turns and bounds their length", () => {
    const history = Array.from({ length: 10 }, (_, i) => ({
      role: "user" as const,
      text: `${i}`.repeat(2000),
    }));
    const trimmed = trimHistory(history);
    assert.equal(trimmed.length, 6);
    assert.equal(trimmed[0]?.text[0], "4");
    assert.equal(trimmed[0]?.text.length, 1000);
  });
});
