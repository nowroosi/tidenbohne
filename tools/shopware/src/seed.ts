/**
 * Seeds the Tidenbohne catalog into Shopware via the Admin API:
 * unit, categories, search configuration, property groups, products with weight
 * variants, example reviews, and links everything to the headless sales channel identified by
 * SHOPWARE_ACCESS_KEY.
 *
 * Idempotent: all IDs are derived from stable keys, so running it again updates
 * the existing data. Usage: pnpm shopware:seed
 */
import { readFile } from "node:fs/promises";
import {
  createAdminClient,
  drainMessageQueue,
  runScript,
  sync,
  type AdminClient,
} from "./admin.js";
import { requireEnv } from "./env.js";
import { buildSyncOperations, type SeedContext } from "./payload.js";
import { parseProductsCsv } from "./products-csv.js";
import { parseReviews } from "./reviews.js";

/** Shopware's fixed ID of the system default currency (EUR in a default installation). */
const DEFAULT_CURRENCY_ID = "b7d2554b0ce847cd82f3ac9bd1c0dfca";
/** Shopware's fixed ID of the system default language. */
const SYSTEM_LANGUAGE_ID = "2fbb5fe2e29a4d70aa5854ce7ce3e20b";

const csvPath = new URL("../data/products.csv", import.meta.url);
const reviewsPath = new URL("../data/reviews.json", import.meta.url);

async function lookupContext(client: AdminClient, accessKey: string): Promise<SeedContext> {
  const salesChannels = await client.invoke("searchSalesChannel post /search/sales-channel", {
    body: { filter: [{ type: "equals", field: "accessKey", value: accessKey }], limit: 1 },
  });
  const salesChannel = salesChannels.data.data?.[0];
  if (!salesChannel) {
    throw new Error(
      "No sales channel found for SHOPWARE_ACCESS_KEY. Create the headless sales channel first (docs/shopware-setup.md).",
    );
  }

  const taxes = await client.invoke("searchTax post /search/tax", { body: {} });
  const taxIdByRate = Object.fromEntries(
    (taxes.data.data ?? []).map((tax: { id: string; taxRate: number }) => [tax.taxRate, tax.id]),
  );

  const languages = await client.invoke("searchLanguage post /search/language", {
    body: { filter: [{ type: "equals", field: "locale.code", value: "de-DE" }], limit: 1 },
  });
  const germanId = languages.data.data?.[0]?.id;
  if (!germanId) throw new Error("Language de-DE is not installed in Shopware.");
  const languageIds = [...new Set([SYSTEM_LANGUAGE_ID, germanId])];

  const searchConfigs = await client.invoke(
    "searchProductSearchConfig post /search/product-search-config",
    {
      body: {
        filter: [{ type: "equalsAny", field: "languageId", value: languageIds.join("|") }],
        associations: { configFields: {} },
      },
    },
  );
  // Both JSON and JSON:API response shapes are typed; we request plain JSON.
  type SearchConfig = { configFields?: { id: string; field: string }[] };
  const searchConfigFields = ((searchConfigs.data.data ?? []) as SearchConfig[]).flatMap((config) =>
    (config.configFields ?? []).map(({ id, field }) => ({ id, field })),
  );
  if (searchConfigFields.length === 0) {
    throw new Error("No product search configuration found in Shopware.");
  }

  return {
    salesChannelId: salesChannel.id,
    salesChannelLanguageId: salesChannel.languageId,
    shippingMethodId: salesChannel.shippingMethodId,
    currencyId: DEFAULT_CURRENCY_ID,
    taxIdByRate,
    languageIds,
    searchConfigFields,
  };
}

runScript(async () => {
  const rows = parseProductsCsv(await readFile(csvPath, "utf8"));
  console.log(`products.csv: ${rows.length} products valid`);
  const reviews = parseReviews(await readFile(reviewsPath, "utf8"), rows);
  console.log(`reviews.json: ${reviews.length} example reviews valid`);

  const client = createAdminClient();
  const context = await lookupContext(client, requireEnv("SHOPWARE_ACCESS_KEY"));
  console.log(`sales channel: ${context.salesChannelId}`);

  const operations = buildSyncOperations(context, rows, reviews);
  await sync(client, operations);
  for (const operation of operations) {
    console.log(`  ${operation.action.padEnd(6)} ${operation.entity} (${operation.key})`);
  }

  const handled = await drainMessageQueue(client);
  console.log(`indexing: ${handled} queued messages processed`);
  console.log("Seed finished.");
});
