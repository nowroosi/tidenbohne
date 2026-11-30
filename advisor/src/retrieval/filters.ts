import type { ProductKind } from "@tidenbohne/catalog";

/** Hard filters extracted from a customer question. Empty array/null = no restriction. */
export interface SearchFilters {
  maxPrice: number | null;
  minPrice: number | null;
  kind: ProductKind | null;
  brewing: string[];
  roastLevel: string[];
  acidity: string[];
  origin: string[];
  decaf: boolean | null;
}

export const NO_FILTERS: SearchFilters = {
  maxPrice: null,
  minPrice: null,
  kind: null,
  brewing: [],
  roastLevel: [],
  acidity: [],
  origin: [],
  decaf: null,
};

const NUMBER = "(\\d+(?:[.,]\\d{1,2})?)";
const CURRENCY = "\\s*(?:€|euro|eur)?";
const MAX = new RegExp(
  "(?:unter|bis(?:\\s+zu)?|maximal|max\\.?|höchstens|weniger\\s+als|<|nicht\\s+mehr\\s+als)\\s*" +
    NUMBER +
    CURRENCY,
  "i",
);
const MIN = new RegExp("(?:über|ab|mindestens|mehr\\s+als|>)\\s*" + NUMBER + CURRENCY, "i");
const UNIT_AFTER = /^\s*(?:g|kg|gramm|tassen|stück|personen)\b/i;

const toNumber = (value: string) => Number(value.replace(",", "."));

/**
 * Price limits stated in the question ("unter 15 €", "bis 20 Euro", "ab 10 €").
 * Deterministic and therefore preferred over the LLM's reading of prices.
 * Weights and amounts ("250 g", "6 Tassen") are not taken as prices; a lower
 * limit needs an explicit currency.
 */
export function parsePriceHints(text: string): Pick<SearchFilters, "maxPrice" | "minPrice"> {
  const result: Pick<SearchFilters, "maxPrice" | "minPrice"> = { maxPrice: null, minPrice: null };
  const max = MAX.exec(text);
  // "unter 250 g" is a weight, not a price: skip when a unit follows the number.
  if (max?.[1] && !UNIT_AFTER.test(text.slice(max.index + max[0].length))) {
    result.maxPrice = toNumber(max[1]);
  }
  const min = MIN.exec(text);
  if (min?.[1] && /€|euro|eur/i.test(min[0])) result.minPrice = toNumber(min[1]);
  return result;
}

/** Combines LLM filters with deterministic price hints (hints win). */
export function mergeFilters(fromLlm: SearchFilters, question: string): SearchFilters {
  const prices = parsePriceHints(question);
  return {
    ...fromLlm,
    maxPrice: prices.maxPrice ?? fromLlm.maxPrice,
    minPrice: prices.minPrice ?? fromLlm.minPrice,
  };
}
