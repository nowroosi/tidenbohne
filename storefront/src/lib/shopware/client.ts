import "server-only";
import { createAPIClient } from "@shopware/api-client";
import type { operations } from "@shopware/api-client/store-api-types";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing environment variable ${name} (see storefront/.env.example).`);
  }
  return value;
}

/**
 * Store API client. Server-only: the access key never reaches the browser.
 * Pass the customer's context token for cart and session requests.
 */
export function createStoreClient(contextToken?: string) {
  return createAPIClient<operations>({
    baseURL: requireEnv("SHOPWARE_STORE_API_URL"),
    accessToken: requireEnv("SHOPWARE_ACCESS_KEY"),
    contextToken,
  });
}

export type StoreClient = ReturnType<typeof createStoreClient>;
