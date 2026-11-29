import { parse } from "csv-parse/sync";
import {
  BADGES,
  flattenCategories,
  slugify,
  PROPERTY_GROUPS,
  TAX_RATE_BY_TYPE,
  WEIGHT_VARIANTS,
  type Badge,
  type PropertyGroupKey,
  type ProductType,
} from "./catalog.js";

/**
 * One product as described in data/products.csv (semicolon separated, UTF-8,
 * multiple values separated by "|"). See docs/catalog.md for the column reference.
 */
export interface ProductRow {
  productNumber: string;
  type: ProductType;
  name: string;
  description: string;
  categoryKeys: string[];
  /** Property option labels per group (weight is handled as variants, not here). */
  properties: Record<Exclude<PropertyGroupKey, "weight">, string[]>;
  /** Gross prices in EUR. Coffee: one per weight variant; others: a single price. */
  prices: {
    single?: number;
    byWeight?: Record<(typeof WEIGHT_VARIANTS)[number]["suffix"], number>;
  };
  stock: number;
  /** Additional search terms (synonyms), e.g. "koffeinfrei" for decaf coffee. */
  searchKeywords: string[];
  /** Badges shown on the product card ("Neu", "Bestseller"). */
  badges: Badge[];
  /** URL slug derived from the name, unique across the catalog. */
  slug: string;
}

export const CSV_COLUMNS = [
  "productNumber",
  "type",
  "name",
  "categories",
  "roastLevel",
  "acidity",
  "brewing",
  "origin",
  "flavor",
  "price250",
  "price500",
  "price1000",
  "price",
  "stock",
  "description",
  "searchKeywords",
  "badges",
] as const;

type RawRow = Record<(typeof CSV_COLUMNS)[number], string>;

export class CsvValidationError extends Error {
  constructor(public readonly problems: string[]) {
    super(`products.csv is invalid:\n- ${problems.join("\n- ")}`);
    this.name = "CsvValidationError";
  }
}

const splitList = (value: string): string[] =>
  value
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);

export function parseProductsCsv(content: string): ProductRow[] {
  const records = parse(content, {
    delimiter: ";",
    columns: true,
    bom: true,
    skip_empty_lines: true,
    trim: true,
  }) as RawRow[];

  const problems: string[] = [];
  const header = records[0] ? Object.keys(records[0]) : [];
  const missing = CSV_COLUMNS.filter((column) => !header.includes(column));
  if (missing.length > 0) {
    throw new CsvValidationError([`missing columns: ${missing.join(", ")}`]);
  }

  const categoryKeyByName = new Map(flattenCategories().map((c) => [c.name, c.key]));
  const seenNumbers = new Set<string>();
  const seenSlugs = new Set<string>();

  const rows = records.map((raw, index): ProductRow => {
    const line = index + 2; // header is line 1
    const at = (message: string) =>
      problems.push(`line ${line} (${raw.productNumber}): ${message}`);

    if (!raw.productNumber) at("productNumber is required");
    if (seenNumbers.has(raw.productNumber)) at("duplicate productNumber");
    seenNumbers.add(raw.productNumber);
    if (!raw.name) at("name is required");
    const slug = slugify(raw.name);
    if (seenSlugs.has(slug)) at(`name gives a duplicate URL slug "${slug}"`);
    seenSlugs.add(slug);

    const badges = splitList(raw.badges) as Badge[];
    for (const badge of badges) {
      if (!BADGES.includes(badge)) at(`unknown badge "${badge}"`);
    }
    if (!raw.description) at("description is required");

    const type = raw.type as ProductType;
    if (!(type in TAX_RATE_BY_TYPE)) at(`unknown type "${raw.type}"`);

    const categoryKeys = splitList(raw.categories).map((name) => {
      const key = categoryKeyByName.get(name);
      if (!key) at(`unknown category "${name}"`);
      return key ?? name;
    });
    if (categoryKeys.length === 0) at("at least one category is required");

    const properties = {} as ProductRow["properties"];
    for (const group of PROPERTY_GROUPS) {
      if (group.key === "weight") continue;
      const values = splitList(raw[group.key]);
      for (const value of values) {
        if (!group.options.includes(value)) at(`unknown ${group.name} "${value}"`);
      }
      properties[group.key] = values;
    }

    const toPrice = (column: keyof RawRow): number | undefined => {
      if (!raw[column]) return undefined;
      const value = Number(raw[column].replace(",", "."));
      if (!Number.isFinite(value) || value <= 0) at(`${column} must be a positive number`);
      return value;
    };

    const prices: ProductRow["prices"] = {};
    if (type === "coffee") {
      const byWeight = {} as NonNullable<ProductRow["prices"]["byWeight"]>;
      for (const variant of WEIGHT_VARIANTS) {
        const price = toPrice(variant.priceColumn);
        if (price === undefined) at(`${variant.priceColumn} is required for coffee`);
        byWeight[variant.suffix] = price ?? 0;
      }
      prices.byWeight = byWeight;
      if (raw.price) at("coffee uses price250/price500/price1000, not price");
    } else {
      prices.single = toPrice("price");
      if (prices.single === undefined) at(`price is required for ${raw.type}`);
    }

    const stock = Number(raw.stock);
    if (!Number.isInteger(stock) || stock < 0) at("stock must be a non-negative integer");

    return {
      productNumber: raw.productNumber,
      type,
      name: raw.name,
      description: raw.description,
      categoryKeys,
      properties,
      prices,
      stock,
      searchKeywords: splitList(raw.searchKeywords),
      badges,
      slug,
    };
  });

  if (problems.length > 0) throw new CsvValidationError(problems);
  return rows;
}
