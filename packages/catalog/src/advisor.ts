import type { ProductSummary } from "./types.js";

/**
 * Contract between storefront and advisor service (POST /chat).
 * The storefront calls the advisor server-side only.
 */

export interface AdvisorTurn {
  role: "user" | "assistant";
  text: string;
}

export interface AdvisorRequest {
  message: string;
  /** Previous turns of this conversation, oldest first (kept in the browser only). */
  history: AdvisorTurn[];
}

export interface AdvisorRecommendation {
  product: ProductSummary;
}

export interface AdvisorResponse {
  /** Short answer in German (du), 1–3 sentences. */
  reply: string;
  /** Recommended products; only products from the shop, at most three. */
  recommendations: AdvisorRecommendation[];
  /** One sentence why these products fit (shown once below the cards). */
  why?: string;
  /** Set when nothing fits: honest reason and up to three alternatives. */
  noMatch?: {
    alternatives: Array<{ label: string; href: string }>;
  };
}

/** Limits shared by both sides. */
export const ADVISOR_LIMITS = {
  messageMaxLength: 500,
  historyMaxTurns: 6,
  maxRecommendations: 3,
} as const;
