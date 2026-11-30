import { serve } from "@hono/node-server";
import { advise } from "./advisor.js";
import { fetchCatalog } from "./catalog/fetch.js";
import { fetchCatalogFingerprint } from "./catalog/fingerprint.js";
import { syncCatalog } from "./catalog/sync.js";
import { loadConfig } from "./config.js";
import { migrate } from "./db/migrate.js";
import { createPool } from "./db/pool.js";
import { createEmbeddingProvider } from "./embeddings/index.js";
import { AnthropicAdvisorLlm } from "./llm/anthropic.js";
import { loadFacets, searchProducts, type Facets } from "./retrieval/search.js";
import { buildApp, RateLimiter } from "./server.js";

/** Structured one-line logs; never logs customer messages. */
const log = (event: Record<string, unknown>) =>
  console.log(JSON.stringify({ time: new Date().toISOString(), ...event }));

const config = loadConfig();
const pool = createPool(config.databaseUrl);
const embeddings = createEmbeddingProvider(config);
const llm = new AnthropicAdvisorLlm(config.llm.apiKey, config.llm.model);

await migrate(pool, (message) => log({ event: "migration", message }));

// Facets change only with the catalog: cache them and refresh after each sync.
let facets: Promise<Facets> = loadFacets(pool);

// Syncs run one after another (schedule, change checks, empty index never overlap).
let syncQueue: Promise<void> = Promise.resolve();
function runSync(reason: string): Promise<void> {
  syncQueue = syncQueue.then(() => doSync(reason));
  return syncQueue;
}

async function doSync(reason: string) {
  try {
    const catalog = await fetchCatalog(config.shopware.storeApiUrl, config.shopware.accessKey);
    const result = await syncCatalog(pool, embeddings, catalog);
    facets = loadFacets(pool);
    log({ event: "sync", reason, ...result });
  } catch (error) {
    log({
      event: "sync_failed",
      reason,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

const { rows } = await pool.query<{ count: string }>("SELECT count(*) FROM products");
if (Number(rows[0]?.count ?? 0) === 0) await runSync("empty-index");
// Change detection: a tiny Store API request; a full sync only when it differs.
if (config.changeCheckSeconds > 0) {
  let fingerprint: string | undefined;
  const check = async () => {
    try {
      const current = await fetchCatalogFingerprint(
        config.shopware.storeApiUrl,
        config.shopware.accessKey,
      );
      if (fingerprint !== undefined && current !== fingerprint) await runSync("catalog-change");
      fingerprint = current;
    } catch (error) {
      log({
        event: "change_check_failed",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };
  await check();
  setInterval(() => void check(), config.changeCheckSeconds * 1000).unref();
}
if (config.syncIntervalMinutes > 0) {
  setInterval(() => void runSync("schedule"), config.syncIntervalMinutes * 60_000).unref();
}

const app = buildApp({
  apiSecret: config.apiSecret,
  dailyLimiter: new RateLimiter(config.dailyQuestionLimit, 24 * 60 * 60 * 1000),
  log,
  advise: (request) =>
    advise(request, {
      llm,
      facets: () => facets,
      embedQuery: (text) => embeddings.embedQuery(text),
      search: (vector, filters, limit, onlyAvailable) =>
        searchProducts(pool, vector, filters, { limit, onlyAvailable }),
      log,
    }),
});

const server = serve({ fetch: app.fetch, port: config.port }, (info) => {
  log({ event: "listening", url: `http://localhost:${info.port}`, model: config.llm.model });
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => void pool.end().then(() => process.exit(0)));
  });
}
