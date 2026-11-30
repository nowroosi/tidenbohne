import {
  ADVISOR_LIMITS,
  formatBasePriceLine,
  formatPrice,
  type AdvisorRequest,
  type AdvisorResponse,
  type AdvisorTurn,
} from "@tidenbohne/catalog";
import { mergeFilters, NO_FILTERS, type SearchFilters } from "./retrieval/filters.js";
import type { Candidate, Facets } from "./retrieval/search.js";
import type { AdvisorLlm, PromptProduct } from "./llm/types.js";

export interface AdvisorDeps {
  llm: AdvisorLlm;
  facets: () => Promise<Facets>;
  embedQuery: (text: string) => Promise<number[]>;
  search: (vector: number[], filters: SearchFilters, limit: number) => Promise<Candidate[]>;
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

/** Keeps the last turns and bounds their length (the browser sends the history). */
export function trimHistory(history: AdvisorTurn[]): AdvisorTurn[] {
  return history.slice(-ADVISOR_LIMITS.historyMaxTurns).map((turn) => ({
    role: turn.role,
    text: turn.text.slice(0, 1000),
  }));
}

export function toPromptProducts(candidates: Candidate[]): PromptProduct[] {
  return candidates.map((candidate, index) => {
    const { summary } = candidate;
    return {
      key: `P${index + 1}`,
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
    };
  });
}

/**
 * Answers a customer question with real products only:
 * 1. LLM extracts hard filters + a search query (deterministic price hints win),
 * 2. SQL filters + vector search find candidates,
 * 3. LLM picks and explains from the candidates,
 * 4. guard: only keys of actual candidates survive; otherwise honest no-match.
 */
export async function advise(request: AdvisorRequest, deps: AdvisorDeps): Promise<AdvisorResponse> {
  const message = request.message.trim().slice(0, ADVISOR_LIMITS.messageMaxLength);
  const history = trimHistory(request.history);

  const extracted = await deps.llm.extractQuery({ message, history, facets: await deps.facets() });
  const filters = mergeFilters(extracted.filters, message);
  const candidates = extracted.offTopic
    ? []
    : await deps.search(await deps.embedQuery(extracted.searchQuery), filters, CANDIDATES);

  const products = toPromptProducts(candidates);
  const answer = await deps.llm.answer({
    message,
    history,
    products,
    offTopic: extracted.offTopic,
  });

  // Guard: map keys back to real candidates, drop anything unknown or repeated.
  const byKey = new Map(products.map((product, index) => [product.key, candidates[index]!]));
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
    recommended: chosen.length,
    unknownKeys,
  });

  if (!answer.noMatch && chosen.length > 0) {
    return {
      reply: answer.reply,
      recommendations: chosen.map((candidate) => ({ product: candidate.summary })),
      why: answer.why || undefined,
    };
  }

  // Nothing fits (or the model named nothing usable): honest answer + alternatives.
  const reply = answer.noMatch ? answer.reply : FALLBACK_NO_MATCH;
  if (extracted.offTopic) {
    return { reply, recommendations: [], noMatch: { alternatives: OFF_TOPIC_ALTERNATIVES } };
  }
  const relaxed = await deps.search(
    await deps.embedQuery(extracted.searchQuery),
    { ...NO_FILTERS, kind: filters.kind, decaf: filters.decaf },
    3,
  );
  return {
    reply,
    recommendations: [],
    noMatch: {
      alternatives: relaxed.map(({ summary }) => ({
        label: `${summary.name} · ${summary.kind === "coffee" ? "ab " : ""}${formatPrice(summary.price.amount)}`,
        href: `/produkt/${summary.slug}`,
      })),
    },
  };
}
