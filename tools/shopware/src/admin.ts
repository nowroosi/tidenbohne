/**
 * Shared Admin API helpers for the seed and maintenance scripts.
 */
import { ApiClientError, createAdminAPIClient } from "@shopware/api-client";
import type { operations } from "@shopware/api-client/admin-api-types";
import { requireEnv, shopwareUrl } from "./env.js";
import { CsvValidationError } from "./products-csv.js";
import type { SyncOperation } from "./payload.js";

export type AdminClient = ReturnType<typeof createAdminAPIClient>;
type SyncBody = operations["sync post /_action/sync"]["body"];

/** Admin API client authenticated with the integration credentials from .env. */
export function createAdminClient(): AdminClient {
  return createAdminAPIClient({
    baseURL: `${shopwareUrl()}/api`,
    credentials: {
      grant_type: "client_credentials",
      client_id: requireEnv("SHOPWARE_ADMIN_CLIENT_ID"),
      client_secret: requireEnv("SHOPWARE_ADMIN_CLIENT_SECRET"),
    },
  });
}

/** Sends all operations in one transactional sync request (fails as a whole). */
export async function sync(client: AdminClient, operations: SyncOperation[]): Promise<void> {
  // The generated GenericRecord type omits booleans (e.g. `active: true`), which the
  // Sync API accepts. The payload shape is covered by unit tests, so we cast here.
  const body = operations.map(({ action, entity, payload, criteria }) => ({
    action,
    entity,
    payload,
    ...(criteria ? { criteria } : {}),
  })) as SyncBody;
  await client.invoke("sync post /_action/sync", { body, headers: { "fail-on-error": true } });
}

/**
 * Shopware indexes only part of a large write inline and queues the rest
 * (listing categories, search keywords, variant prices). Without a running
 * worker those products would be missing from listings and search. We process
 * the queue through the same endpoint the admin's browser worker uses, so the
 * data is complete when a script returns.
 */
export async function drainMessageQueue(client: AdminClient, maxRounds = 120): Promise<number> {
  let total = 0;
  for (let round = 0; round < maxRounds; round++) {
    try {
      const { data } = await client.invoke("consumeMessages post /_action/message-queue/consume", {
        body: { receiver: "async" },
      });
      const handled = data.handledMessages ?? 0;
      if (handled === 0) return total;
      total += handled;
    } catch (error) {
      // 409: the container's cron worker is consuming right now (queue locked).
      // It processes the same messages, so wait briefly and try again.
      if (!(error instanceof ApiClientError) || error.status !== 409) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`Message queue not empty after ${maxRounds} rounds; is a message failing?`);
}

/** Runs a script's main function with readable error output and a proper exit code. */
export function runScript(main: () => Promise<void>): void {
  main().catch((error: unknown) => {
    if (error instanceof CsvValidationError) {
      console.error(error.message);
    } else if (error instanceof ApiClientError) {
      console.error(`Shopware API error ${error.status} at ${error.url}`);
      const errors = (error.details?.errors ?? []) as { code?: string; detail?: string }[];
      console.error(
        JSON.stringify(
          errors.map(({ code, detail }) => ({ code, detail })),
          null,
          2,
        ),
      );
    } else {
      console.error(error);
    }
    process.exitCode = 1;
  });
}
