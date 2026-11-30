/**
 * Cheap change detection for the catalog: one Store API request returning
 * the number of products (incl. variants), the latest change and how many
 * are available. When this fingerprint changes, the advisor runs a full sync.
 *
 * Why not webhooks: Shopware registers app webhooks only for apps with an
 * app server (app secret), and its webhook target validation rightly blocks
 * plain-HTTP private addresses like the advisor inside the Docker network.
 */
export interface FingerprintResponse {
  total?: number;
  aggregations?: {
    lastChange?: { max?: string | null };
    availableCount?: { count?: number };
  };
}

export const FINGERPRINT_CRITERIA = {
  limit: 1,
  includes: { product: ["id"] },
  "total-count-mode": "exact",
  aggregations: [
    { name: "lastChange", type: "max", field: "updatedAt" },
    {
      name: "available",
      type: "filter",
      filter: [{ type: "equals", field: "available", value: true }],
      aggregation: { name: "availableCount", type: "count", field: "id" },
    },
  ],
};

export function fingerprintFrom(response: FingerprintResponse): string {
  const aggregations = response.aggregations ?? {};
  return [
    response.total ?? 0,
    aggregations.lastChange?.max ?? "",
    aggregations.availableCount?.count ?? 0,
  ].join("|");
}

export async function fetchCatalogFingerprint(
  storeApiUrl: string,
  accessKey: string,
): Promise<string> {
  const response = await fetch(`${storeApiUrl}/product`, {
    method: "POST",
    headers: {
      "sw-access-key": accessKey,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(FINGERPRINT_CRITERIA),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Store API ${response.status} for the catalog fingerprint`);
  return fingerprintFrom((await response.json()) as FingerprintResponse);
}
