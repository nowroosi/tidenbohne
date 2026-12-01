/**
 * Storefront domain types. UI components only know these types, never the
 * raw Shopware entities; the mappers in ./mappers.ts translate between both.
 * The advisor service (phase 3) can reuse the same shapes.
 */

export type Badge = "Neu" | "Bestseller";

export type PropertyKey = "roastLevel" | "acidity" | "brewing" | "origin" | "flavor" | "weight";

/** A price as shown to customers, always gross EUR. */
export interface Price {
  amount: number;
  /** Unit price required by the German PAngV, e.g. 51.60 per "kg". */
  unitPrice?: { amount: number; unit: string };
  /** Content of the priced item, e.g. "250 g". */
  content?: string;
}

/** Taste profile on a 1–5 scale, derived from the three-step properties. */
export interface TasteProfile {
  acidity?: number;
  roast?: number;
}

/** coffee = weight variants, bundle = tasting set, accessory = equipment. */
export type ProductKind = "coffee" | "bundle" | "accessory";

/** Average and number of published reviews. */
export interface RatingSummary {
  /** 1–5, rounded to one decimal. */
  average: number;
  count: number;
}

export interface Review {
  id: string;
  name: string;
  quote: string;
  rating: number;
  /** Brewing method of the reviewer, e.g. "Siebträger". */
  meta?: string;
  /** ISO date. */
  date: string;
  /** Written example of the demo shop, not a customer review. Always labeled. */
  example: boolean;
}

export interface ProductSummary {
  id: string;
  /** What "In den Warenkorb" on a card adds: the cheapest (250 g) variant or the product itself. */
  cartItemId: string;
  kind: ProductKind;
  productNumber: string;
  slug: string;
  name: string;
  /** Flavor notes, e.g. ["Schokolade", "Nuss"]. */
  flavor: string[];
  roastLevel?: string;
  acidity?: string;
  /** Cheapest variant (coffee) or the single price. */
  price: Price;
  available: boolean;
  hasVariants: boolean;
  badges: Badge[];
  /** Only when reviews were loaded and at least one is published. */
  rating?: RatingSummary;
}

export interface ProductVariant {
  id: string;
  productNumber: string;
  /** Weight option label, e.g. "250 g". */
  label: string;
  price: Price;
  available: boolean;
}

export interface ProductDetail extends ProductSummary {
  descriptionHtml: string;
  /** Categories the product is assigned to (for breadcrumbs). */
  categoryIds: string[];
  brewing: string[];
  origin: string[];
  taste: TasteProfile;
  /** Weight variants in catalog order (empty for products without variants). */
  variants: ProductVariant[];
}

export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  /** Storefront path, e.g. "/kaffee/espresso". */
  path: string;
  children: CategoryNode[];
}

export interface FilterOption {
  id: string;
  name: string;
  /** URL value, e.g. "french-press". */
  value: string;
  selected: boolean;
  /** False when no product matches together with the other active filters. */
  available: boolean;
}

export interface FilterGroup {
  key: PropertyKey;
  name: string;
  /** URL parameter, e.g. "roestgrad". */
  param: string;
  options: FilterOption[];
}

export interface SortOption {
  key: string;
  label: string;
}

export interface Listing {
  products: ProductSummary[];
  total: number;
  page: number;
  pageCount: number;
  filters: FilterGroup[];
  sortings: SortOption[];
  sort: string;
}
