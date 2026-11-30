import { createHash } from "node:crypto";

/**
 * Deterministic Shopware IDs (32 hex chars) derived from stable business keys.
 * The same key always yields the same ID, which makes the seed idempotent:
 * re-running it updates existing entities instead of creating duplicates.
 */
export function stableId(namespace: string, key: string): string {
  return createHash("md5").update(`tidenbohne:${namespace}:${key}`).digest("hex");
}

export const ids = {
  category: (key: string) => stableId("category", key),
  propertyGroup: (key: string) => stableId("property-group", key),
  propertyOption: (groupKey: string, option: string) =>
    stableId("property-option", `${groupKey}:${option}`),
  product: (productNumber: string) => stableId("product", productNumber),
  configuratorSetting: (productNumber: string, option: string) =>
    stableId("configurator-setting", `${productNumber}:${option}`),
  visibility: (productNumber: string, salesChannelId: string) =>
    stableId("visibility", `${productNumber}:${salesChannelId}`),
  unit: (shortCode: string) => stableId("unit", shortCode),
  tag: (name: string) => stableId("tag", name),
  shippingPrice: (shippingMethodId: string, key: string) =>
    stableId("shipping-price", `${shippingMethodId}:${key}`),
  customFieldSet: (name: string) => stableId("custom-field-set", name),
  customField: (name: string) => stableId("custom-field", name),
  review: (productNumber: string, index: number) =>
    stableId("product-review", `${productNumber}:${index}`),
};
