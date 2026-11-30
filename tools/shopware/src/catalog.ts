/**
 * Static catalog structure of the Tidenbohne shop: category tree and property
 * groups. Products (data/products.csv) may only reference values defined here,
 * which is validated before anything is sent to Shopware.
 */

export interface CategoryDefinition {
  /** Stable key, used for deterministic IDs. Never change it once seeded. */
  key: string;
  name: string;
  children?: CategoryDefinition[];
}

/** Root category, becomes the navigation entry point of the headless sales channel. */
export const CATEGORY_TREE: CategoryDefinition = {
  key: "root",
  name: "Tidenbohne",
  children: [
    {
      key: "coffee",
      name: "Kaffee",
      children: [
        { key: "espresso", name: "Espresso" },
        { key: "filter-coffee", name: "Filterkaffee" },
        { key: "decaf", name: "Entkoffeiniert" },
      ],
    },
    { key: "bundles", name: "Probierpakete" },
    {
      key: "accessories",
      name: "Zubehör",
      children: [
        { key: "grinders", name: "Mühlen" },
        { key: "brewing-gear", name: "Filter & Kannen" },
      ],
    },
  ],
};

export type PropertyGroupKey =
  "roastLevel" | "acidity" | "brewing" | "origin" | "flavor" | "weight";

export interface PropertyGroupDefinition {
  key: PropertyGroupKey;
  name: string;
  /**
   * "position" keeps the order below (e.g. hell → mittel → dunkel),
   * "alphanumeric" sorts by name.
   */
  sortingType: "position" | "alphanumeric";
  options: readonly string[];
}

export const PROPERTY_GROUPS: readonly PropertyGroupDefinition[] = [
  {
    key: "roastLevel",
    name: "Röstgrad",
    sortingType: "position",
    options: ["hell", "mittel", "dunkel"],
  },
  {
    key: "acidity",
    name: "Säure",
    sortingType: "position",
    options: ["niedrig", "mittel", "hoch"],
  },
  {
    key: "brewing",
    name: "Zubereitung",
    sortingType: "alphanumeric",
    options: [
      "AeroPress",
      "Cold Brew",
      "Filtermaschine",
      "French Press",
      "Handfilter",
      "Herdkanne",
      "Siebträger",
      "Vollautomat",
    ],
  },
  {
    key: "origin",
    name: "Herkunft",
    sortingType: "alphanumeric",
    options: [
      "Äthiopien",
      "Blend",
      "Brasilien",
      "Guatemala",
      "Honduras",
      "Indien",
      "Kenia",
      "Kolumbien",
      "Peru",
      "Ruanda",
    ],
  },
  {
    key: "flavor",
    name: "Geschmack",
    sortingType: "alphanumeric",
    options: ["Beere", "Blumig", "Karamell", "Nuss", "Schokolade", "Würzig", "Zitrus"],
  },
  {
    key: "weight",
    name: "Gewicht",
    sortingType: "position",
    options: ["250 g", "500 g", "1 kg"],
  },
];

/** Weight variants of coffee products: option label, CSV price column, weight in kg. */
export const WEIGHT_VARIANTS = [
  { option: "250 g", priceColumn: "price250", suffix: "250", kg: 0.25 },
  { option: "500 g", priceColumn: "price500", suffix: "500", kg: 0.5 },
  { option: "1 kg", priceColumn: "price1000", suffix: "1000", kg: 1 },
] as const;

/** German VAT: coffee (and coffee bundles) 7 %, accessories 19 %. */
export const TAX_RATE_BY_TYPE = {
  coffee: 7,
  bundle: 7,
  accessory: 19,
} as const;

export type ProductType = keyof typeof TAX_RATE_BY_TYPE;

/** Flattens the category tree into a list with parent references, depth-first. */
export function flattenCategories(
  node: CategoryDefinition = CATEGORY_TREE,
  parentKey: string | null = null,
): Array<CategoryDefinition & { parentKey: string | null }> {
  return [
    { ...node, parentKey },
    ...(node.children ?? []).flatMap((child) => flattenCategories(child, node.key)),
  ];
}

/**
 * Storefront search configuration (Shopware "Search" settings, per language).
 * Shopware's default only searches name, product number and manufacturer, so a
 * search for a flavor ("Schokolade") or an origin ("Kenia") found nothing.
 * Higher ranking = stronger influence on the result order.
 */
export const SEARCH_FIELDS: ReadonlyArray<{
  field: string;
  searchable: boolean;
  tokenize: boolean;
  ranking: number;
}> = [
  { field: "productNumber", searchable: true, tokenize: false, ranking: 1000 },
  { field: "customSearchKeywords", searchable: true, tokenize: true, ranking: 800 },
  { field: "name", searchable: true, tokenize: true, ranking: 700 },
  { field: "properties.name", searchable: true, tokenize: true, ranking: 500 },
  { field: "categories.name", searchable: true, tokenize: true, ranking: 300 },
  { field: "description", searchable: true, tokenize: true, ranking: 100 },
];

/** Product badges ("Neu", "Bestseller"), stored as Shopware tags. */
export const BADGES = ["Neu", "Bestseller"] as const;
export type Badge = (typeof BADGES)[number];

/**
 * Custom field set for storefront data. `tidenbohne_slug` holds the URL slug
 * (/produkt/<slug>), so the storefront resolves a product by URL with one
 * filtered request instead of loading the whole catalog.
 */
export const CUSTOM_FIELDS = {
  set: "tidenbohne",
  slug: "tidenbohne_slug",
  /** Set on the seeded example reviews; the storefront labels them "Beispiel". */
  reviewExample: "tidenbohne_review_example",
  /** Brewing method of the reviewer, shown on the review card. */
  reviewBrewing: "tidenbohne_review_brewing",
} as const;

/** URL slug: lowercase ASCII, German umlauts transliterated, words joined by "-". */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Shipping costs of the sales channel's shipping method, calculated by cart
 * value: 4,90 € below 39 €, free from 39 € (must match SHOP.freeShippingFrom in
 * the storefront, which shows the "free shipping from" progress).
 */
export const SHIPPING = {
  cost: 4.9,
  freeFrom: 39,
  taxRate: 19,
} as const;
