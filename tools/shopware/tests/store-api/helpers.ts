import { readFile } from "node:fs/promises";
import { createAPIClient } from "@shopware/api-client";
import { requireEnv, shopwareUrl } from "../../src/env.js";
import { parseProductsCsv, type ProductRow } from "../../src/products-csv.js";

/** A fresh Store API client = a fresh anonymous customer session (own cart). */
export function createStoreClient() {
  return createAPIClient({
    baseURL: `${shopwareUrl()}/store-api`,
    accessToken: requireEnv("SHOPWARE_ACCESS_KEY"),
  });
}

/** The catalog as seeded, so expectations follow data/products.csv. */
export async function loadCatalog(): Promise<ProductRow[]> {
  return parseProductsCsv(
    await readFile(new URL("../../data/products.csv", import.meta.url), "utf8"),
  );
}
