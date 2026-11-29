/**
 * Embedding provider interface. The advisor only depends on this, so the
 * local model can be swapped for a hosted API (e.g. Voyage AI) in one file.
 */
export interface EmbeddingProvider {
  /** Model identifier stored with each vector (re-embed on change). */
  readonly model: string;
  readonly dimensions: number;
  /** Embeds product texts (passages). */
  embedDocuments(texts: string[]): Promise<number[][]>;
  /** Embeds a customer question (query). */
  embedQuery(text: string): Promise<number[]>;
}
