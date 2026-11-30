import type { AdvisorTurn, ProductKind } from "@tidenbohne/catalog";
import type { SearchFilters } from "../retrieval/filters.js";
import type { Facets } from "../retrieval/search.js";

export interface ExtractedQuery {
  filters: SearchFilters;
  /** Question rewritten for semantic search (taste, use, occasion). */
  searchQuery: string;
  /** Not about coffee or brewing equipment at all (e.g. tea, weather). */
  offTopic: boolean;
}

/** A product as shown to the LLM, with a short key instead of the real ID. */
export interface PromptProduct {
  key: string;
  name: string;
  kind: ProductKind;
  price: string;
  basePrice?: string;
  decaf: boolean;
  roastLevel?: string;
  acidity?: string;
  flavor: string[];
  brewing: string[];
  origin: string[];
  description: string;
  /** Asked for by name but sold out: may be mentioned, never recommended. */
  soldOut?: boolean;
}

export interface LlmAnswer {
  reply: string;
  /** Keys of the recommended products (P1, P2 …), best first. */
  productKeys: string[];
  /** One sentence why the products fit; empty when nothing fits. */
  why: string;
  noMatch: boolean;
}

/** The advisor depends on this interface only (tests use a fake). */
export interface AdvisorLlm {
  extractQuery(input: {
    message: string;
    history: AdvisorTurn[];
    facets: Facets;
  }): Promise<ExtractedQuery>;
  answer(input: {
    message: string;
    history: AdvisorTurn[];
    products: PromptProduct[];
    /** Shown when nothing matches all wishes: may be mentioned, never recommended. */
    alternatives: PromptProduct[];
    /** Soft preferences (roast level, acidity) had to be dropped to find these products. */
    relaxedSoft?: boolean;
    offTopic: boolean;
  }): Promise<LlmAnswer>;
}

/** The model declined or returned no usable structured output. */
export class LlmUnavailableError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "LlmUnavailableError";
  }
}
