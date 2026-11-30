import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Facets } from "../retrieval/search.js";
import { ANSWER_SYSTEM, EXTRACT_SYSTEM, answerUserPrompt, extractUserPrompt } from "./prompts.js";
import {
  LlmUnavailableError,
  type AdvisorLlm,
  type ExtractedQuery,
  type LlmAnswer,
} from "./types.js";

/** Array of allowed values; falls back to free strings if a facet is empty. */
function valuesOf(values: string[]) {
  const [first, ...rest] = values;
  return z.array(first === undefined ? z.string() : z.enum([first, ...rest]));
}

/**
 * Filter schema built from the values that exist in the catalog, so the
 * structured output can only contain real roast levels, brewing methods etc.
 */
function extractSchema(facets: Facets) {
  return z.object({
    maxPrice: z.number().nullable(),
    minPrice: z.number().nullable(),
    kind: z.enum(["coffee", "bundle", "accessory"]).nullable(),
    brewing: valuesOf(facets.brewing),
    roastLevel: valuesOf(facets.roastLevel),
    acidity: valuesOf(facets.acidity),
    origin: valuesOf(facets.origin),
    decaf: z.boolean().nullable(),
    searchQuery: z.string(),
    offTopic: z.boolean(),
  });
}

const answerSchema = z.object({
  reply: z.string(),
  productKeys: z.array(z.string()),
  why: z.string(),
  noMatch: z.boolean(),
});

/**
 * Shopping advisor LLM on the Anthropic API (model from LLM_MODEL, default
 * Claude Haiku 5.5). Both steps are short, well-specified tasks, so they run
 * at low effort with structured outputs.
 */
export class AnthropicAdvisorLlm implements AdvisorLlm {
  private readonly client: Anthropic;

  constructor(
    apiKey: string,
    private readonly model: string,
  ) {
    if (!apiKey) throw new Error("Missing LLM_API_KEY (Anthropic API key) in .env");
    this.client = new Anthropic({ apiKey, timeout: 20_000, maxRetries: 2 });
  }

  private async parse<T extends z.ZodType>(
    system: string,
    content: string,
    schema: T,
  ): Promise<z.infer<T>> {
    let response;
    try {
      response = await this.client.messages.parse({
        model: this.model,
        max_tokens: 2048,
        system,
        messages: [{ role: "user", content }],
        output_config: { effort: "low", format: zodOutputFormat(schema) },
      });
    } catch (error) {
      throw new LlmUnavailableError("LLM request failed", { cause: error });
    }
    if (response.stop_reason === "refusal") {
      throw new LlmUnavailableError(
        `LLM declined the request (${response.stop_details?.category ?? "unknown"})`,
      );
    }
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      throw new LlmUnavailableError(`LLM returned no usable output (${response.stop_reason})`);
    }
    return response.parsed_output;
  }

  async extractQuery({
    message,
    history,
    facets,
  }: Parameters<AdvisorLlm["extractQuery"]>[0]): Promise<ExtractedQuery> {
    const { searchQuery, offTopic, ...filters } = await this.parse(
      EXTRACT_SYSTEM,
      extractUserPrompt(message, history, facets),
      extractSchema(facets),
    );
    return { filters, searchQuery: searchQuery.trim() || message, offTopic };
  }

  async answer({
    message,
    history,
    products,
    alternatives,
    offTopic,
    relaxedSoft,
  }: Parameters<AdvisorLlm["answer"]>[0]): Promise<LlmAnswer> {
    return this.parse(
      ANSWER_SYSTEM,
      answerUserPrompt(message, history, products, offTopic, alternatives, relaxedSoft),
      answerSchema,
    );
  }
}
