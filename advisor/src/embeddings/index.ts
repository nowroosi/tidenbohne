import { fileURLToPath } from "node:url";
import type { AdvisorConfig } from "../config.js";
import { LocalEmbeddingProvider } from "./local.js";
import type { EmbeddingProvider } from "./provider.js";

/** Model files live in advisor/.cache/models (override with EMBEDDING_CACHE_DIR). */
export function createEmbeddingProvider(config: AdvisorConfig): EmbeddingProvider {
  const cacheDir =
    process.env.EMBEDDING_CACHE_DIR ??
    fileURLToPath(new URL("../../.cache/models", import.meta.url));
  return new LocalEmbeddingProvider(config.embedding.model, cacheDir);
}

export type { EmbeddingProvider };
