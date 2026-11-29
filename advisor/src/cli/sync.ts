/** Syncs the shop catalog into the advisor index. Usage: pnpm advisor:sync */
import { fetchCatalog } from "../catalog/fetch.js";
import { syncCatalog } from "../catalog/sync.js";
import { loadConfig } from "../config.js";
import { migrate } from "../db/migrate.js";
import { createPool } from "../db/pool.js";
import { createEmbeddingProvider } from "../embeddings/index.js";

const config = loadConfig();
const pool = createPool(config.databaseUrl);
try {
  await migrate(pool);
  const started = Date.now();
  const catalog = await fetchCatalog(config.shopware.storeApiUrl, config.shopware.accessKey);
  const result = await syncCatalog(pool, createEmbeddingProvider(config), catalog);
  console.log(
    `sync: ${result.total} products, ${result.embedded} embedded, ${result.removed} removed (${Date.now() - started} ms)`,
  );
} finally {
  await pool.end();
}
