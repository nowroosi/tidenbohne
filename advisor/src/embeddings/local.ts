import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";
import type { EmbeddingProvider } from "./provider.js";

/**
 * Local embeddings with a multilingual E5 model (ONNX, runs on CPU inside the
 * advisor). Product texts and questions never leave the server for this step.
 *
 * E5 models expect the prefixes "query: " and "passage: "; without them the
 * retrieval quality drops noticeably.
 */
export class LocalEmbeddingProvider implements EmbeddingProvider {
  readonly dimensions = 384;
  private extractor: Promise<FeatureExtractionPipeline> | undefined;

  constructor(
    readonly model: string,
    private readonly cacheDir: string,
  ) {}

  private load(): Promise<FeatureExtractionPipeline> {
    // Downloaded once into cacheDir, then loaded from disk.
    this.extractor ??= pipeline("feature-extraction", this.model, {
      cache_dir: this.cacheDir,
      dtype: "q8",
    }) as Promise<FeatureExtractionPipeline>;
    return this.extractor;
  }

  private async embed(texts: string[]): Promise<number[][]> {
    const extractor = await this.load();
    const output = await extractor(texts, { pooling: "mean", normalize: true });
    const vectors = output.tolist() as number[][];
    for (const vector of vectors) {
      if (vector.length !== this.dimensions) {
        throw new Error(
          `Expected ${this.dimensions} dimensions from ${this.model}, got ${vector.length}`,
        );
      }
    }
    return vectors;
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    const vectors: number[][] = [];
    // Small batches keep memory flat on a small VPS.
    for (let i = 0; i < texts.length; i += 16) {
      vectors.push(...(await this.embed(texts.slice(i, i + 16).map((t) => `passage: ${t}`))));
    }
    return vectors;
  }

  async embedQuery(text: string): Promise<number[]> {
    const [vector] = await this.embed([`query: ${text}`]);
    if (!vector) throw new Error("No embedding returned");
    return vector;
  }
}
