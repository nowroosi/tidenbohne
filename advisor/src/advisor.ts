import {
  ADVISOR_LIMITS,
  formatBasePriceLine,
  formatPrice,
  slugify,
  type AdvisorRequest,
  type AdvisorResponse,
  type AdvisorTurn,
} from "@tidenbohne/catalog";
import { mergeFilters, NO_FILTERS, type SearchFilters } from "./retrieval/filters.js";
import type { Candidate, Facets } from "./retrieval/search.js";
import type { AdvisorLlm, PromptProduct } from "./llm/types.js";
import { redactPersonalData } from "./privacy/redact.js";

export interface AdvisorDeps {
  llm: AdvisorLlm;
  facets: () => Promise<Facets>;
  embedQuery: (text: string) => Promise<number[]>;
  search: (
    vector: number[],
    filters: SearchFilters,
    limit: number,
    onlyAvailable: boolean,
  ) => Promise<Candidate[]>;
  log?: (event: Record<string, unknown>) => void;
}

const CANDIDATES = 6;
const FALLBACK_NO_MATCH =
  "Dazu habe ich in unserem Sortiment leider nichts Passendes gefunden. Schau dir gern die Vorschläge unten an oder schreib unseren Röstern.";
const OFF_TOPIC_ALTERNATIVES = [
  { label: "Unsere Kaffees", href: "/kaffee" },
  { label: "Probierpakete", href: "/probierpakete" },
  { label: "Zubehör", href: "/zubehoer" },
];

/**
 * Keeps the last turns, bounds their length (the browser sends the history)
 * and removes personal data before anything reaches the LLM.
 */
export function trimHistory(history: AdvisorTurn[]): AdvisorTurn[] {
  return history.slice(-ADVISOR_LIMITS.historyMaxTurns).map((turn) => ({
    role: turn.role,
    text: redactPersonalData(turn.text.slice(0, 1000)),
  }));
}

export function toPromptProducts(
  candidates: Candidate[],
  prefix = "P",
  offset = 0,
): PromptProduct[] {
  return candidates.map((candidate, index) => {
    const { summary } = candidate;
    return {
      key: `${prefix}${offset + index + 1}`,
      name: summary.name,
      kind: summary.kind,
      price: `${summary.kind === "coffee" ? "ab " : ""}${formatPrice(summary.price.amount)}`,
      basePrice: formatBasePriceLine(summary.price),
      decaf: candidate.decaf,
      roastLevel: summary.roastLevel,
      acidity: summary.acidity,
      flavor: summary.flavor,
      brewing: candidate.brewing,
      origin: candidate.origin,
      description: candidate.document.slice(0, 600),
      ...(summary.available ? {} : { soldOut: true }),
    };
  });
}

/** Generic words that do not identify a product by name. */
const GENERIC_WORDS = new Set([
  "espresso",
  "filter",
  "kaffee",
  "decaf",
  "probierpaket",
  "probierset",
  "cold",
  "brew",
]);

/**
 * True when the customer names this product, e.g. "Ruanda" in
 * "Ich möchte den Ruanda Nyamasheke" (distinctive words of 5+ letters).
 */
export function namesProduct(message: string, productName: string): boolean {
  const asked = new Set(slugify(message).split("-"));
  return slugify(productName)
    .split("-")
    .some((word) => word.length >= 5 && !GENERIC_WORDS.has(word) && asked.has(word));
}

/** Removes leaked prompt keys such as "(P1)", "A2" or "X1" from customer-facing text. */
export function stripKeys(text: string): string {
  return text
    .replace(/\s*\((?:[PAX]\d+(?:,\s*)?)+\)/g, "")
    .replace(/\b[PAX]\d+\b:?\s*/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const toAlternative = ({ summary }: Candidate) => ({
  label: `${summary.name} · ${summary.kind === "coffee" ? "ab " : ""}${formatPrice(summary.price.amount)}`,
  href: `/produkt/${summary.slug}`,
});

/**
 * Answers a customer question with real products only:
 * 1. LLM extracts hard filters + a search query (deterministic price hints win),
 * 2. SQL filters + vector search find candidates (soft preferences are
 *    dropped before giving up),
 * 3. LLM picks and explains from the candidates,
 * 4. guard: only keys of actual candidates survive; otherwise honest no-match.
 */
export async function advise(request: AdvisorRequest, deps: AdvisorDeps): Promise<AdvisorResponse> {
  const message = redactPersonalData(
    request.message.trim().slice(0, ADVISOR_LIMITS.messageMaxLength),
  );
  const history = trimHistory(request.history);

  const extracted = await deps.llm.extractQuery({ message, history, facets: await deps.facets() });
  const filters = mergeFilters(extracted.filters, message);
  const relaxedFilters: SearchFilters = { ...NO_FILTERS, kind: filters.kind, decaf: filters.decaf };

  let candidates: Candidate[] = [];
  let relaxedSoft = false;
  let soldOutNamed: Candidate[] = [];
  let relaxed: Candidate[] = [];
  let vector: number[] | undefined;
  if (!extracted.offTopic) {
    vector = await deps.embedQuery(extracted.searchQuery);
    const [available, anyAvailability] = await Promise.all([
      deps.search(vector, filters, CANDIDATES, true),
      deps.search(vector, NO_FILTERS, 5, false),
    ]);
    candidates = available;
    // Roast level and acidity usually come from vague words ("kräftig", "mild"):
    // soft preferences. Price, decaf, kind and brewing method stay hard.
    if (candidates.length === 0 && (filters.roastLevel.length > 0 || filters.acidity.length > 0)) {
      candidates = await deps.search(
        vector,
        { ...filters, roastLevel: [], acidity: [] },
        CANDIDATES,
        true,
      );
      relaxedSoft = candidates.length > 0;
    }
    // Sold-out products the customer asks for by name: the advisor may say so honestly.
    soldOutNamed = anyAvailability.filter(
      (c) => !c.summary.available && namesProduct(message, c.summary.name),
    );
    // Nothing matches all wishes: give the model concrete alternatives for an honest answer.
    if (candidates.length === 0) relaxed = await deps.search(vector, relaxedFilters, 3, true);
  }

  const products = [
    ...toPromptProducts(candidates),
    // Own key prefix, so sold-out products can't be mistaken for recommendable ones.
    ...toPromptProducts(soldOutNamed, "X"),
  ];
  const alternatives = toPromptProducts(relaxed, "A");
  const answer = await deps.llm.answer({
    message,
    history,
    products,
    alternatives,
    offTopic: extracted.offTopic,
    relaxedSoft,
  });

  // Guard: only keys of available candidates can become recommendations.
  const byKey = new Map(candidates.map((candidate, index) => [`P${index + 1}`, candidate]));
  const chosen = [...new Set(answer.productKeys)]
    .map((key) => byKey.get(key))
    .filter((candidate): candidate is Candidate => candidate !== undefined)
    .slice(0, ADVISOR_LIMITS.maxRecommendations);
  const unknownKeys = answer.productKeys.filter((key) => !byKey.has(key));

  deps.log?.({
    event: "advice",
    filters,
    offTopic: extracted.offTopic,
    candidates: candidates.length,
    relaxedSoft,
    soldOutNamed: soldOutNamed.length,
    recommended: chosen.length,
    unknownKeys,
  });

  if (!answer.noMatch && chosen.length > 0) {
    return {
      reply: stripKeys(answer.reply),
      recommendations: chosen.map((candidate) => ({ product: candidate.summary })),
      why: stripKeys(answer.why) || undefined,
    };
  }

  // Nothing fits (or the model named nothing usable): honest answer + alternatives.
  const reply = answer.noMatch ? stripKeys(answer.reply) : FALLBACK_NO_MATCH;
  if (extracted.offTopic || !vector) {
    return { reply, recommendations: [], noMatch: { alternatives: OFF_TOPIC_ALTERNATIVES } };
  }
  if (relaxed.length === 0) relaxed = await deps.search(vector, relaxedFilters, 3, true);
  return { reply, recommendations: [], noMatch: { alternatives: relaxed.map(toAlternative) } };
}
