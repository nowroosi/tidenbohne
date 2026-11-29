import type { PropertyKey } from "./types.js";

/**
 * Shopware property groups (German names as seeded) mapped to stable keys and
 * URL parameters. Order = order of the filter groups in the storefront.
 */
export const PROPERTY_GROUPS: ReadonlyArray<{ name: string; key: PropertyKey; param: string }> = [
  { name: "Röstgrad", key: "roastLevel", param: "roestgrad" },
  { name: "Säure", key: "acidity", param: "saeure" },
  { name: "Zubereitung", key: "brewing", param: "zubereitung" },
  { name: "Herkunft", key: "origin", param: "herkunft" },
  { name: "Geschmack", key: "flavor", param: "geschmack" },
  { name: "Gewicht", key: "weight", param: "gewicht" },
];

/** Groups offered as listing filters (weight is a variant option, not a filter). */
export const FILTER_GROUP_KEYS: readonly PropertyKey[] = [
  "roastLevel",
  "acidity",
  "brewing",
  "origin",
  "flavor",
];

export const propertyKeyByGroupName = new Map(PROPERTY_GROUPS.map((g) => [g.name, g.key]));

/**
 * Three-step properties on the 1–5 scale of the TasteProfile component
 * (see docs/design-system.md, open points). 2/3/4 so that the component's
 * labels match the data: roast 2 = "hell", 3 = "mittel", 4 = "dunkel";
 * acidity 2 = "mild", 3 = "ausgewogen", 4 = "lebendig".
 */
export const TASTE_SCALE: Record<string, number> = {
  niedrig: 2,
  hell: 2,
  mittel: 3,
  hoch: 4,
  dunkel: 4,
};
