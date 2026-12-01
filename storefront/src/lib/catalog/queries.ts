import "server-only";
import { ApiClientError } from "@shopware/api-client";
import { cacheLife, cacheTag } from "next/cache";
import { createStoreClient } from "../shopware/client";
import { slugify } from "@tidenbohne/catalog";
import {
  aggregationGroups,
  buildFilterGroups,
  PAGE_SIZE,
  resolveSort,
  selectedOptionIds,
  SORTINGS,
  type FilterSelection,
} from "./listing";
import {
  findCategoryByPath,
  mapCategoryTree,
  mapProductDetail,
  mapProductSummary,
  mapReview,
  productSlug,
} from "@tidenbohne/catalog";
import type {
  CategoryNode,
  Listing,
  ProductDetail,
  ProductSummary,
  RatingSummary,
} from "@tidenbohne/catalog";
import { pickFeaturedReviews, type FeaturedReview } from "./reviews";

/**
 * Catalog queries. Catalog data is the same for every visitor, so it is cached
 * ("use cache") and tagged "catalog" for revalidation after a seed or import.
 * Cart and session data never go through these functions.
 */

/** Published reviews only; the shop rating on cards is computed from them. */
const PUBLISHED_REVIEWS = {
  filter: [{ type: "equals" as const, field: "status", value: true }],
};

const PRODUCT_ASSOCIATIONS = {
  properties: { associations: { group: {} } },
  tags: {},
  productReviews: PUBLISHED_REVIEWS,
};

/**
 * Cards only need the points of each review, not the texts. "includes" is
 * keyed by entity, so this trims the reviews and leaves products untouched.
 */
const REVIEW_POINTS_ONLY = { includes: { product_review: ["points"] } };

function catalogCache() {
  cacheTag("catalog");
  cacheLife("hours");
}

export async function getCategoryTree(): Promise<CategoryNode[]> {
  "use cache";
  catalogCache();
  const { data } = await createStoreClient().invoke(
    "readNavigation post /navigation/{activeId}/{rootId}",
    {
      pathParams: { activeId: "main-navigation", rootId: "main-navigation" },
      body: { depth: 2 },
    },
  );
  return mapCategoryTree(data);
}

export async function getCategoryByPath(segments: string[]): Promise<CategoryNode | undefined> {
  return findCategoryByPath(await getCategoryTree(), segments);
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  catalogCache();
  const client = createStoreClient();
  const { data } = await client.invoke("readProduct post /product", {
    body: {
      filter: [
        { type: "equals", field: "customFields.tidenbohne_slug", value: slug },
        { type: "equals", field: "parentId", value: null },
      ],
      associations: PRODUCT_ASSOCIATIONS,
      ...REVIEW_POINTS_ONLY,
      limit: 1,
    },
  });
  const product = data.elements[0];
  if (!product) return null;

  let variants: typeof data.elements = [];
  if ((product.childCount ?? 0) > 0) {
    const children = await client.invoke("readProduct post /product", {
      body: {
        filter: [{ type: "equals", field: "parentId", value: product.id }],
        associations: { options: { associations: { group: {} } }, unit: {} },
        limit: 25,
      },
    });
    variants = children.data.elements;
  }
  return mapProductDetail(product, variants);
}

/** All filter options of a category (unfiltered), used to map URL slugs to option IDs. */
async function getFilterDefinitions(categoryId: string) {
  "use cache";
  catalogCache();
  const { data } = await createStoreClient().invoke(
    "readProductListing post /product-listing/{categoryId}",
    { pathParams: { categoryId }, body: { limit: 1 } },
  );
  return aggregationGroups(data.aggregations);
}

/**
 * Shopware answers 404 for a page beyond the last one (e.g. an old link after
 * filters changed the result count). Such pages fall back to page 1.
 */
function isPageOutOfRange(error: unknown, page: number): boolean {
  return page > 1 && error instanceof ApiClientError && error.status === 404;
}

export async function getListing(params: {
  categoryId: string;
  selection: FilterSelection;
  sort?: string;
  page?: number;
}): Promise<Listing> {
  "use cache";
  catalogCache();
  const sort = resolveSort(params.sort);
  const page = Math.max(1, Math.floor(params.page ?? 1));
  const definitions = await getFilterDefinitions(params.categoryId);
  const optionIds = selectedOptionIds(definitions, params.selection);

  let data;
  try {
    ({ data } = await createStoreClient().invoke(
      "readProductListing post /product-listing/{categoryId}",
      {
        pathParams: { categoryId: params.categoryId },
        body: {
          limit: PAGE_SIZE,
          p: page,
          order: sort,
          associations: PRODUCT_ASSOCIATIONS,
          ...REVIEW_POINTS_ONLY,
          ...(optionIds.length > 0
            ? { properties: optionIds.join("|"), "reduce-aggregations": "1" }
            : {}),
        },
      },
    ));
  } catch (error) {
    if (isPageOutOfRange(error, page)) return getListing({ ...params, page: 1 });
    throw error;
  }

  return {
    products: data.elements.map(mapProductSummary),
    total: data.total ?? 0,
    page,
    pageCount: Math.max(1, Math.ceil((data.total ?? 0) / PAGE_SIZE)),
    filters: buildFilterGroups(
      definitions,
      optionIds.length > 0 ? aggregationGroups(data.aggregations) : null,
      params.selection,
    ),
    sortings: [...SORTINGS],
    sort,
  };
}

export async function searchProducts(query: string, page = 1): Promise<Listing> {
  "use cache";
  catalogCache();
  let data;
  try {
    ({ data } = await createStoreClient().invoke("searchPage post /search", {
      body: {
        search: query,
        limit: PAGE_SIZE,
        p: page,
        associations: PRODUCT_ASSOCIATIONS,
        ...REVIEW_POINTS_ONLY,
        "no-aggregations": "1",
      },
    }));
  } catch (error) {
    if (isPageOutOfRange(error, page)) return searchProducts(query, 1);
    throw error;
  }
  return {
    products: data.elements.map(mapProductSummary),
    total: data.total ?? 0,
    page,
    pageCount: Math.max(1, Math.ceil((data.total ?? 0) / PAGE_SIZE)),
    filters: [],
    sortings: [],
    sort: "score",
  };
}

/** Live suggestions for the header search (first few hits). */
export async function suggestProducts(query: string, limit = 5): Promise<ProductSummary[]> {
  "use cache";
  catalogCache();
  const { data } = await createStoreClient().invoke("searchSuggest post /search-suggest", {
    body: { search: query, limit, associations: PRODUCT_ASSOCIATIONS, ...REVIEW_POINTS_ONLY },
  });
  return data.elements.slice(0, limit).map(mapProductSummary);
}

/** Products with a badge tag, e.g. the "Bestseller" row on the home page. */
export async function getProductsByBadge(badge: "Neu" | "Bestseller", limit = 8) {
  "use cache";
  catalogCache();
  const { data } = await createStoreClient().invoke("readProduct post /product", {
    body: {
      filter: [
        { type: "equals", field: "tags.name", value: badge },
        { type: "equals", field: "parentId", value: null },
      ],
      associations: PRODUCT_ASSOCIATIONS,
      ...REVIEW_POINTS_ONLY,
      limit,
    },
  });
  return data.elements.map(mapProductSummary);
}

/** Published reviews of one product, newest first. */
export async function getProductReviews(productId: string, limit = 6) {
  "use cache";
  catalogCache();
  const { data } = await createStoreClient().invoke(
    "readProductReviews post /product/{productId}/reviews",
    {
      pathParams: { productId },
      body: { limit, sort: [{ field: "createdAt", order: "DESC" }] },
    },
  );
  return (data.elements ?? []).map(mapReview);
}

/** Home page: the best recent reviews across the shop and the overall rating. */
export async function getFeaturedReviews(
  limit = 3,
): Promise<{ summary?: RatingSummary; reviews: FeaturedReview[] }> {
  "use cache";
  catalogCache();
  const { data } = await createStoreClient().invoke("readProduct post /product", {
    body: {
      filter: [{ type: "equals", field: "parentId", value: null }],
      associations: { productReviews: PUBLISHED_REVIEWS },
      includes: {
        product: ["id", "name", "translated", "productReviews"],
        product_review: ["id", "externalUser", "content", "points", "createdAt", "customFields"],
      },
      limit: MAX_LIMIT,
    },
  });
  const reviews = data.elements.flatMap((product) =>
    (product.productReviews ?? []).map((review) => ({
      ...mapReview(review),
      product: {
        name: product.translated?.name ?? product.name,
        href: `/produkt/${productSlug(product)}`,
      },
    })),
  );
  return pickFeaturedReviews(reviews, limit);
}

/**
 * "Passt gut zu": coffee → equipment for the same brewing methods,
 * equipment → coffee for the brewing methods it serves.
 */
export async function getPairings(product: ProductDetail, limit = 4): Promise<ProductSummary[]> {
  const tree = await getCategoryTree();
  const targetSlug = product.kind === "accessory" ? "kaffee" : "zubehoer";
  const target = tree.find((category) => category.slug === targetSlug);
  if (!target || product.brewing.length === 0) return [];
  const listing = await getListing({
    categoryId: target.id,
    selection: { zubereitung: product.brewing.map(slugify) },
  });
  return listing.products.filter((p) => p.id !== product.id && p.available).slice(0, limit);
}

/** Store API maximum page size (MAX_LIMIT). */
const MAX_LIMIT = 100;

/** Slugs of all products (static generation of product pages), paged by MAX_LIMIT. */
export async function getAllProductSlugs(): Promise<string[]> {
  "use cache";
  catalogCache();
  const client = createStoreClient();
  const slugs: string[] = [];
  for (let page = 1; ; page++) {
    const { data } = await client.invoke("readProduct post /product", {
      body: {
        filter: [{ type: "equals", field: "parentId", value: null }],
        limit: MAX_LIMIT,
        page,
      },
    });
    slugs.push(...data.elements.map((product) => mapProductSummary(product).slug));
    if (data.elements.length < MAX_LIMIT) return slugs;
  }
}
