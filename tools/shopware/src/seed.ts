/**
 * Seeds the Tidenbohne catalog into Shopware via the Admin API:
 * unit, categories, property groups, products with weight variants, and links
 * everything to the headless sales channel identified by SHOPWARE_ACCESS_KEY.
 *
 * Idempotent: all IDs are derived from stable keys, so running it again updates
 * the existing data. Usage: pnpm shopware:seed
 */
import { readFile } from "node:fs/promises";
import { ApiClientError, createAdminAPIClient } from "@shopware/api-client";
import type { operations } from "@shopware/api-client/admin-api-types";
import { requireEnv, shopwareUrl } from "./env.js";
import { buildSyncOperations, type SeedContext } from "./payload.js";
import { CsvValidationError, parseProductsCsv } from "./products-csv.js";

/** Shopware's fixed ID of the system default currency (EUR in a default installation). */
const DEFAULT_CURRENCY_ID = "b7d2554b0ce847cd82f3ac9bd1c0dfca";
/** Shopware's fixed ID of the system default language. */
const SYSTEM_LANGUAGE_ID = "2fbb5fe2e29a4d70aa5854ce7ce3e20b";

const csvPath = new URL("../data/products.csv", import.meta.url);

type AdminClient = ReturnType<typeof createAdminAPIClient>;
type SyncBody = operations["sync post /_action/sync"]["body"];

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

  return {
    salesChannelId: salesChannel.id,
    currencyId: DEFAULT_CURRENCY_ID,
    taxIdByRate,
    languageIds: [...new Set([SYSTEM_LANGUAGE_ID, germanId])],
  };
}

/**
 * Shopware indexes only part of a large write inline and queues the rest
 * (listing categories, search keywords, variant prices). Without a running
 * worker those products would be missing from listings and search. We process
 * the queue through the same endpoint the admin's browser worker uses, so the
 * catalog is complete when the seed returns.
 */
async function drainMessageQueue(client: AdminClient, maxRounds = 50): Promise<number> {
  let total = 0;
  for (let round = 0; round < maxRounds; round++) {
    const { data } = await client.invoke("consumeMessages post /_action/message-queue/consume", {
      body: { receiver: "async" },
    });
    const handled = data.handledMessages ?? 0;
    if (handled === 0) return total;
    total += handled;
  }
  throw new Error(`Message queue not empty after ${maxRounds} rounds; is a message failing?`);
}

async function main() {
  const rows = parseProductsCsv(await readFile(csvPath, "utf8"));
  console.log(`products.csv: ${rows.length} products valid`);

  const client = createAdminAPIClient({
    baseURL: `${shopwareUrl()}/api`,
    credentials: {
      grant_type: "client_credentials",
      client_id: requireEnv("SHOPWARE_ADMIN_CLIENT_ID"),
      client_secret: requireEnv("SHOPWARE_ADMIN_CLIENT_SECRET"),
    },
  });

  const context = await lookupContext(client, requireEnv("SHOPWARE_ACCESS_KEY"));
  console.log(`sales channel: ${context.salesChannelId}`);

  const operations = buildSyncOperations(context, rows);
  // The generated GenericRecord type omits booleans (e.g. `active: true`), which the
  // Sync API accepts. The payload shape is covered by unit tests, so we cast here.
  const body = operations.map(({ action, entity, payload, criteria }) => ({
    action,
    entity,
    payload,
    ...(criteria ? { criteria } : {}),
  })) as SyncBody;
  await client.invoke("sync post /_action/sync", {
    body,
    headers: { "fail-on-error": true },
  });

  for (const operation of operations) {
    console.log(`  ${operation.action.padEnd(6)} ${operation.entity} (${operation.key})`);
  }

  const handled = await drainMessageQueue(client);
  console.log(`indexing: ${handled} queued messages processed`);
  console.log("Seed finished.");
}

main().catch((error: unknown) => {
  if (error instanceof CsvValidationError) {
    console.error(error.message);
  } else if (error instanceof ApiClientError) {
    console.error(`Shopware API error ${error.status} at ${error.url}`);
    console.error(JSON.stringify(error.details, null, 2));
  } else {
    console.error(error);
  }
  process.exitCode = 1;
});
