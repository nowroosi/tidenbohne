import type { Schemas } from "@shopware/api-client/store-api-types";
import { slugify } from "./slug.js";
import { formatWeight } from "./format.js";
import { propertyKeyByGroupName, TASTE_SCALE } from "./properties.js";
import type {
  Badge,
  CategoryNode,
  Price,
  ProductDetail,
  ProductSummary,
  ProductVariant,
  PropertyKey,
  RatingSummary,
  Review,
} from "./types.js";

type ShopwareProduct = Schemas["Product"];
/** Common shape of calculatedPrice and calculatedCheapestPrice. */
type ShopwarePrice = {
  totalPrice?: number;
  referencePrice?: {
    price?: number;
    purchaseUnit?: number;
    referenceUnit?: number;
    unitName?: string;
  } | null;
};
type ShopwareCategory = Schemas["Category"];
type ShopwareReview = Schemas["ProductReview"];

const BADGES: readonly Badge[] = ["Neu", "Bestseller"];
const SLUG_FIELD = "tidenbohne_slug";
const REVIEW_EXAMPLE_FIELD = "tidenbohne_review_example";
const REVIEW_BREWING_FIELD = "tidenbohne_review_brewing";
/** Shopware returns the unit name ("Kilogramm"); customers read the short code. */
const UNIT_SHORT: Record<string, string> = { Kilogramm: "kg" };

/** The generated types miss translated.customFields, which the API does return. */
function translatedCustomFields(product: ShopwareProduct): Record<string, unknown> {
  const translated = product.translated as unknown as { customFields?: Record<string, unknown> };
  return translated?.customFields ?? {};
}

export function mapPrice(calculated: ShopwarePrice | undefined | null): Price {
  const reference = calculated?.referencePrice;
  const price: Price = { amount: calculated?.totalPrice ?? 0 };
  if (reference?.price && reference.unitName) {
    price.unitPrice = {
      amount: reference.price,
      unit: UNIT_SHORT[reference.unitName] ?? reference.unitName,
    };
    // Content is only meaningful for weights (kg): 0.25 → "250 g".
    if (reference.purchaseUnit && UNIT_SHORT[reference.unitName] === "kg") {
      price.content = formatWeight(reference.purchaseUnit);
    }
  }
  return price;
}

/** Property values grouped by key, in Shopware's option order. */
export function groupProperties(product: ShopwareProduct): Partial<Record<PropertyKey, string[]>> {
  const groups: Partial<Record<PropertyKey, string[]>> = {};
  const options = [...(product.properties ?? [])].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0),
  );
  for (const option of options) {
    const key = propertyKeyByGroupName.get(option.group?.translated?.name ?? option.group?.name);
    if (!key) continue;
    (groups[key] ??= []).push(option.translated?.name ?? option.name);
  }
  return groups;
}

/** Average (one decimal) and count; undefined without reviews. */
export function summarizeRatings(points: number[]): RatingSummary | undefined {
  if (points.length === 0) return undefined;
  const average = points.reduce((sum, value) => sum + value, 0) / points.length;
  return { average: Math.round(average * 10) / 10, count: points.length };
}

export function mapReview(review: ShopwareReview): Review {
  const fields = (review.customFields ?? {}) as Record<string, unknown>;
  const brewing = fields[REVIEW_BREWING_FIELD];
  return {
    id: review.id,
    name: review.externalUser?.trim() || "Kundin oder Kunde",
    quote: review.content,
    rating: review.points ?? 0,
    meta: typeof brewing === "string" && brewing ? brewing : undefined,
    date: review.createdAt ?? "",
    example: fields[REVIEW_EXAMPLE_FIELD] === true,
  };
}

/** Storefront slug: the seeded custom field, derived from the name otherwise. */
export function productSlug(product: ShopwareProduct): string {
  return String(
    translatedCustomFields(product)[SLUG_FIELD] ??
      slugify(product.translated?.name ?? product.name),
  );
}

export function mapProductSummary(product: ShopwareProduct): ProductSummary {
  const properties = groupProperties(product);
  const hasVariants = (product.childCount ?? 0) > 0;
  const tagNames = (product.tags ?? []).map((tag) => tag.name);
  // Present only when the query loaded the reviews association (status filtered there).
  const rating = summarizeRatings(
    (product.productReviews ?? []).map((review) => review.points ?? 0).filter((p) => p > 0),
  );
  return {
    id: product.id,
    cartItemId: product.calculatedCheapestPrice?.variantId ?? product.id,
    // Coffee is the only kind with weight variants; tasting sets carry taste properties.
    kind: hasVariants ? "coffee" : properties.roastLevel ? "bundle" : "accessory",
    productNumber: product.productNumber,
    slug: productSlug(product),
    name: product.translated?.name ?? product.name,
    flavor: properties.flavor ?? [],
    roastLevel: properties.roastLevel?.[0],
    acidity: properties.acidity?.[0],
    // For coffee, the cheapest variant carries the unit price (250 g · €/kg).
    price: mapPrice(hasVariants ? product.calculatedCheapestPrice : product.calculatedPrice),
    available: product.available ?? false,
    hasVariants,
    badges: BADGES.filter((badge) => tagNames.includes(badge)),
    ...(rating ? { rating } : {}),
  };
}

export function mapVariant(variant: ShopwareProduct): ProductVariant {
  const option = variant.options?.[0];
  const price = mapPrice(variant.calculatedPrice);
  // Shopware omits the reference price when content equals the reference unit
  // (1 kg per kg). The design system still shows "1 kg · 34,90 €/kg", so derive it.
  const unitName = variant.unit?.translated?.name ?? variant.unit?.name;
  if (!price.unitPrice && variant.purchaseUnit && variant.referenceUnit && unitName) {
    const unit = UNIT_SHORT[unitName] ?? unitName;
    price.unitPrice = {
      amount: Math.round((price.amount / variant.purchaseUnit) * variant.referenceUnit * 100) / 100,
      unit,
    };
    if (unit === "kg") price.content = formatWeight(variant.purchaseUnit);
  }
  return {
    id: variant.id,
    productNumber: variant.productNumber,
    label: option?.translated?.name ?? option?.name ?? variant.productNumber,
    price,
    available: variant.available ?? false,
  };
}

export function mapProductDetail(
  product: ShopwareProduct,
  variants: ShopwareProduct[] = [],
): ProductDetail {
  const summary = mapProductSummary(product);
  const properties = groupProperties(product);
  const mappedVariants = [...variants]
    .sort((a, b) => (a.purchaseUnit ?? 0) - (b.purchaseUnit ?? 0))
    .map(mapVariant);
  return {
    ...summary,
    descriptionHtml: product.translated?.description ?? product.description ?? "",
    categoryIds: product.categoryIds ?? [],
    brewing: properties.brewing ?? [],
    origin: properties.origin ?? [],
    taste: {
      acidity: summary.acidity ? TASTE_SCALE[summary.acidity] : undefined,
      roast: summary.roastLevel ? TASTE_SCALE[summary.roastLevel] : undefined,
    },
    variants: mappedVariants,
    // A product with variants is available if at least one variant is.
    available:
      mappedVariants.length > 0 ? mappedVariants.some((v) => v.available) : summary.available,
  };
}

export function mapCategoryTree(categories: ShopwareCategory[], parentPath = ""): CategoryNode[] {
  return categories
    .filter((category) => category.active !== false && category.visible !== false)
    .map((category) => {
      const name = category.translated?.name ?? category.name;
      const slug = slugify(name);
      const path = `${parentPath}/${slug}`;
      return {
        id: category.id,
        name,
        slug,
        path,
        children: mapCategoryTree(category.children ?? [], path),
      };
    });
}

/** Finds a category anywhere in the tree by ID, depth-first. */
export function findCategoryById(tree: CategoryNode[], id: string): CategoryNode | undefined {
  for (const node of tree) {
    if (node.id === id) return node;
    const child = findCategoryById(node.children, id);
    if (child) return child;
  }
  return undefined;
}

/** Finds a category by its storefront path segments, e.g. ["kaffee", "espresso"]. */
export function findCategoryByPath(
  tree: CategoryNode[],
  segments: string[],
): CategoryNode | undefined {
  let level = tree;
  let found: CategoryNode | undefined;
  for (const segment of segments) {
    found = level.find((category) => category.slug === segment);
    if (!found) return undefined;
    level = found.children;
  }
  return found;
}
