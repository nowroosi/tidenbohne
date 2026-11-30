import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ProductSummary } from "@tidenbohne/catalog";
import { advise, namesProduct, stripKeys, trimHistory, type AdvisorDeps } from "./advisor.js";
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

interface SearchCall {
  filters: SearchFilters;
  limit: number;
  onlyAvailable: boolean;
}

/**
 * Fake dependencies. Searches are routed like the real advisor issues them:
 * filtered search (available), name lookup (any availability), relaxed search (limit 3).
 */
function setup(options: {
  extracted?: Partial<ExtractedQuery>;
  answer: LlmAnswer;
  candidates?: Candidate[];
  anyAvailability?: Candidate[];
  relaxed?: Candidate[];
}) {
  const searches: SearchCall[] = [];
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
    search: async (_vector, filters, limit, onlyAvailable) => {
      searches.push({ filters, limit, onlyAvailable });
      if (!onlyAvailable) return options.anyAvailability ?? [];
      if (limit === 3) return options.relaxed ?? [];
      return options.candidates ?? [];
    },
  };
  return { deps, searches, answerInputs };
}

describe("advise", () => {
  it("returns only products that were actually found, in the model's order", async () => {
    const { deps, answerInputs } = setup({
      candidates: [candidate("Alster Filter", 9.5), candidate("Brasilien Cerrado", 9.9)],
      answer: {
        reply: "Probier Brasilien Cerrado (P2) und Alster Filter (P1).",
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
    assert.equal(response.reply, "Probier Brasilien Cerrado und Alster Filter.");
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

  it("gives the model concrete alternatives when nothing matches, without making them recommendable", async () => {
    const { deps, searches, answerInputs } = setup({
      extracted: {
        filters: { ...NO_FILTERS, maxPrice: 300, decaf: true, brewing: ["French Press"] },
      },
      relaxed: [candidate("Ebbe Decaf Filter", 11.5)],
      answer: {
        reply: "Unter 3 € haben wir leider nichts, entkoffeiniert gibt es ab 11,50 €.",
        productKeys: ["A1"],
        why: "",
        noMatch: true,
      },
    });
    const response = await advise({ message: "Entkoffeiniert unter 3 €", history: [] }, deps);
    assert.equal(searches[0]?.filters.maxPrice, 3);
    const relaxedCall = searches.find((s) => s.limit === 3);
    assert.deepEqual(relaxedCall?.filters, { ...NO_FILTERS, decaf: true });
    assert.equal(answerInputs[0]?.alternatives[0]?.key, "A1");
    assert.equal(response.recommendations.length, 0);
    assert.equal(response.noMatch?.alternatives.length, 1);
  });

  it("drops soft preferences (roast, acidity) before giving up and tells the model", async () => {
    const searches: Array<{ filters: SearchFilters; limit: number }> = [];
    const answers: Array<Parameters<AdvisorLlm["answer"]>[0]> = [];
    const decafEspresso = candidate("Ebbe Decaf Espresso", 11.5);
    const deps: AdvisorDeps = {
      llm: {
        async extractQuery() {
          return {
            filters: {
              ...NO_FILTERS,
              decaf: true,
              brewing: ["Siebträger"],
              roastLevel: ["dunkel"],
            },
            searchQuery: "kräftig ohne Koffein",
            offTopic: false,
          };
        },
        async answer(input) {
          answers.push(input);
          return {
            reply: "Etwas milder, aber passend: Ebbe Decaf Espresso.",
            productKeys: ["P1"],
            why: "…",
            noMatch: false,
          };
        },
      },
      facets: async () => FACETS,
      embedQuery: async () => [0.1],
      search: async (_v, filters, limit, onlyAvailable) => {
        searches.push({ filters, limit });
        if (!onlyAvailable) return [];
        return filters.roastLevel.length > 0 ? [] : [decafEspresso];
      },
    };
    const response = await advise(
      { message: "kräftig, ohne Koffein, Siebträger", history: [] },
      deps,
    );
    const retry = searches.find((s) => s.limit === 6 && s.filters.roastLevel.length === 0);
    assert.deepEqual(retry?.filters, { ...NO_FILTERS, decaf: true, brewing: ["Siebträger"] });
    assert.equal(answers[0]?.relaxedSoft, true);
    assert.deepEqual(
      response.recommendations.map((r) => r.product.name),
      ["Ebbe Decaf Espresso"],
    );
  });

  it("tells the model about sold-out products asked for by name, but never recommends them", async () => {
    const soldOut = candidate("Ruanda Nyamasheke", 13.9, { available: false });
    const { deps, answerInputs } = setup({
      candidates: [candidate("Kenia Nyeri AA", 14.5)],
      anyAvailability: [soldOut, candidate("Kenia Nyeri AA", 14.5)],
      answer: {
        reply: "Der Ruanda Nyamasheke ist gerade ausverkauft, probier den Kenia Nyeri AA.",
        productKeys: ["X1", "P1"],
        why: "Ähnlich fruchtig.",
        noMatch: false,
      },
    });
    const response = await advise(
      { message: "Ich möchte den Ruanda Nyamasheke", history: [] },
      deps,
    );
    const soldOutPrompt = answerInputs[0]?.products.find((p) => p.name === "Ruanda Nyamasheke");
    assert.equal(soldOutPrompt?.soldOut, true);
    assert.equal(soldOutPrompt?.key, "X1");
    assert.deepEqual(
      response.recommendations.map((r) => r.product.name),
      ["Kenia Nyeri AA"],
    );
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

describe("namesProduct", () => {
  it("recognizes distinctive name words, not generic ones", () => {
    assert.equal(namesProduct("Ich möchte den Ruanda Nyamasheke", "Ruanda Nyamasheke"), true);
    assert.equal(namesProduct("habt ihr noch ruanda?", "Ruanda Nyamasheke"), true);
    assert.equal(namesProduct("Ich suche eine Kaffeemühle", "Espressomühle Barkasse"), false);
    assert.equal(namesProduct("Ein guter Espresso", "Fleetenkieker Espresso"), false);
  });
});

describe("stripKeys", () => {
  it("removes leaked prompt keys from customer-facing text", () => {
    assert.equal(
      stripKeys("Der Yirgacheffe (P1) und der Guji (P2) passen."),
      "Der Yirgacheffe und der Guji passen.",
    );
    assert.equal(stripKeys("Beide (P1, P2) sind mild."), "Beide sind mild.");
    assert.equal(stripKeys("P1: Speicherstadt Espresso"), "Speicherstadt Espresso");
    assert.equal(stripKeys("Der Ruanda (X1) ist ausverkauft."), "Der Ruanda ist ausverkauft.");
    assert.equal(stripKeys("Ab 8,90 € pro 250 g."), "Ab 8,90 € pro 250 g.");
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

describe("personal data", () => {
  it("never reaches the LLM, neither in the message nor in the history", async () => {
    const seen: unknown[] = [];
    const { deps } = setup({
      candidates: [candidate("Alster Filter", 9.5)],
      answer: { reply: "Probier P1.", productKeys: ["P1"], why: "…", noMatch: false },
    });
    const extract = deps.llm.extractQuery.bind(deps.llm);
    const answer = deps.llm.answer.bind(deps.llm);
    deps.llm = {
      extractQuery: async (input) => (seen.push(input), extract(input)),
      answer: async (input) => (seen.push(input), answer(input)),
    };
    await advise(
      {
        message: "Kaffee unter 15 €, schick ihn an jana@example.de oder ruf 0170 1234567 an",
        history: [{ role: "user", text: "Konto DE89 3704 0044 0532 0130 00" }],
      },
      deps,
    );
    const sent = JSON.stringify(seen);
    assert.doesNotMatch(sent, /jana@example\.de|0170 1234567|DE89/);
    assert.match(sent, /unter 15 €/);
  });
});
