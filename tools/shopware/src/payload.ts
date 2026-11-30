import {
  BADGES,
  CATEGORY_TREE,
  CUSTOM_FIELDS,
  SHIPPING,
  flattenCategories,
  PROPERTY_GROUPS,
  SEARCH_FIELDS,
  TAX_RATE_BY_TYPE,
  WEIGHT_VARIANTS,
} from "./catalog.js";
import { ids } from "./ids.js";
import type { ProductRow } from "./products-csv.js";
import type { ReviewRow } from "./reviews.js";

/** Values that differ per Shopware instance and are looked up before building the payload. */
export interface SeedContext {
  salesChannelId: string;
  /** Language of the sales channel; reviews are stored in it. */
  salesChannelLanguageId: string;
  /** Default shipping method of the sales channel; its prices are set by the seed. */
  shippingMethodId: string;
  currencyId: string;
  /** Tax IDs keyed by rate (7, 19). */
  taxIdByRate: Record<number, string>;
  /**
   * Languages that receive the German texts. Contains the system default language
   * (a translation for it is mandatory) and German, which the sales channel uses.
   */
  languageIds: string[];
  /**
   * Existing search config fields of the languages above (Shopware creates them
   * on installation; we only update them). One entry per language and field.
   */
  searchConfigFields: { id: string; field: string }[];
}

export interface SyncOperation {
  key: string;
  action: "upsert" | "delete";
  entity: string;
  payload: Record<string, unknown>[];
  criteria?: { type: "equalsAny"; field: string; value: string }[];
}

/** Product visibility "all": listed, searchable and reachable by link. */
const VISIBILITY_ALL = 30;

const KILOGRAM_UNIT_ID = ids.unit("kg");

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function translations<T extends Record<string, unknown>>(context: SeedContext, fields: T) {
  return Object.fromEntries(context.languageIds.map((languageId) => [languageId, fields]));
}

function price(context: SeedContext, gross: number, taxRate: number) {
  return [
    {
      currencyId: context.currencyId,
      gross,
      net: gross / (1 + taxRate / 100),
      linked: true,
    },
  ];
}

function buildUnit(context: SeedContext) {
  return {
    id: KILOGRAM_UNIT_ID,
    translations: translations(context, { shortCode: "kg", name: "Kilogramm" }),
  };
}

function buildCategories(context: SeedContext) {
  const flat = flattenCategories(CATEGORY_TREE);
  return flat.map((category) => {
    const siblings = flat.filter((c) => c.parentKey === category.parentKey);
    const previous = siblings[siblings.indexOf(category) - 1];
    return {
      id: ids.category(category.key),
      parentId: category.parentKey ? ids.category(category.parentKey) : null,
      afterCategoryId: previous ? ids.category(previous.key) : null,
      type: "page",
      active: true,
      visible: true,
      displayNestedProducts: true,
      productAssignmentType: "product",
      translations: translations(context, { name: category.name }),
    };
  });
}

// `position` is a translated field in Shopware 6.7, so it goes into the translations.
function buildPropertyGroups(context: SeedContext) {
  return PROPERTY_GROUPS.map((group, groupIndex) => ({
    id: ids.propertyGroup(group.key),
    displayType: "text",
    sortingType: group.sortingType,
    filterable: true,
    visibleOnProductDetailPage: true,
    translations: translations(context, { name: group.name, position: groupIndex + 1 }),
    options: group.options.map((option, index) => ({
      id: ids.propertyOption(group.key, option),
      translations: translations(context, { name: option, position: index + 1 }),
    })),
  }));
}

// calculation 2 = by cart value (1 = quantity, 3 = weight, 4 = volume).
const CALCULATION_BY_PRICE = 2;

function buildShippingPrices(context: SeedContext) {
  const price = (gross: number) => [
    {
      currencyId: context.currencyId,
      gross,
      net: gross / (1 + SHIPPING.taxRate / 100),
      linked: false,
    },
  ];
  return [
    {
      id: ids.shippingPrice(context.shippingMethodId, "below-free"),
      shippingMethodId: context.shippingMethodId,
      calculation: CALCULATION_BY_PRICE,
      quantityStart: 0,
      quantityEnd: SHIPPING.freeFrom - 0.01,
      currencyPrice: price(SHIPPING.cost),
    },
    {
      id: ids.shippingPrice(context.shippingMethodId, "free"),
      shippingMethodId: context.shippingMethodId,
      calculation: CALCULATION_BY_PRICE,
      quantityStart: SHIPPING.freeFrom,
      quantityEnd: null,
      currencyPrice: price(0),
    },
  ];
}

function buildTags() {
  return BADGES.map((name) => ({ id: ids.tag(name), name }));
}

function buildCustomFieldSet() {
  const label = (text: string) => Object.fromEntries(["en-GB", "de-DE"].map((l) => [l, text]));
  return {
    id: ids.customFieldSet(CUSTOM_FIELDS.set),
    name: CUSTOM_FIELDS.set,
    config: { label: label("Tidenbohne Storefront") },
    relations: ["product", "product_review"].map((entityName) => ({
      id: ids.customFieldSet(`${CUSTOM_FIELDS.set}:${entityName}`),
      entityName,
    })),
    customFields: [
      {
        id: ids.customField(CUSTOM_FIELDS.slug),
        name: CUSTOM_FIELDS.slug,
        type: "text",
        config: { label: label("URL-Slug"), customFieldPosition: 1 },
      },
      {
        id: ids.customField(CUSTOM_FIELDS.reviewExample),
        name: CUSTOM_FIELDS.reviewExample,
        type: "bool",
        config: { label: label("Beispielbewertung"), type: "checkbox", customFieldPosition: 2 },
      },
      {
        id: ids.customField(CUSTOM_FIELDS.reviewBrewing),
        name: CUSTOM_FIELDS.reviewBrewing,
        type: "text",
        config: { label: label("Zubereitung"), customFieldPosition: 3 },
      },
    ],
  };
}

/** Example reviews, published (status true) in the sales channel's language. */
function buildReviews(context: SeedContext, reviews: ReviewRow[]) {
  return reviews.map((review) => ({
    id: ids.review(review.productNumber, review.index),
    productId: ids.product(review.productNumber),
    salesChannelId: context.salesChannelId,
    languageId: context.salesChannelLanguageId,
    externalUser: review.name,
    title: review.title,
    content: review.text,
    points: review.points,
    status: true,
    createdAt: `${review.date}T09:00:00.000+00:00`,
    customFields: {
      [CUSTOM_FIELDS.reviewExample]: true,
      [CUSTOM_FIELDS.reviewBrewing]: review.brewing,
    },
  }));
}

function buildSearchConfigFields(context: SeedContext) {
  return context.searchConfigFields.map(({ id, field }) => {
    const wanted = SEARCH_FIELDS.find((f) => f.field === field);
    // Fields not listed in SEARCH_FIELDS are switched off to keep results precise.
    return wanted
      ? { id, searchable: wanted.searchable, tokenize: wanted.tokenize, ranking: wanted.ranking }
      : { id, searchable: false };
  });
}

function buildProduct(context: SeedContext, row: ProductRow) {
  const taxRate = TAX_RATE_BY_TYPE[row.type];
  const taxId = context.taxIdByRate[taxRate];
  if (!taxId) throw new Error(`No tax with rate ${taxRate} % found in Shopware`);

  const base = {
    id: ids.product(row.productNumber),
    productNumber: row.productNumber,
    active: true,
    taxId,
    stock: row.stock,
    // Only sell what is in stock: a product with stock 0 is shown as unavailable.
    isCloseout: true,
    translations: translations(context, {
      name: row.name,
      description: `<p>${escapeHtml(row.description)}</p>`,
    }),
    customSearchKeywords: row.searchKeywords,
    customFields: { [CUSTOM_FIELDS.slug]: row.slug },
    tags: row.badges.map((badge) => ({ id: ids.tag(badge) })),
    categories: row.categoryKeys.map((key) => ({ id: ids.category(key) })),
    properties: Object.entries(row.properties).flatMap(([groupKey, options]) =>
      options.map((option) => ({ id: ids.propertyOption(groupKey, option) })),
    ),
    visibilities: [
      {
        id: ids.visibility(row.productNumber, context.salesChannelId),
        salesChannelId: context.salesChannelId,
        visibility: VISIBILITY_ALL,
      },
    ],
  };

  if (row.type !== "coffee" || !row.prices.byWeight) {
    return { ...base, price: price(context, row.prices.single ?? 0, taxRate) };
  }

  const byWeight = row.prices.byWeight;
  return {
    ...base,
    // The parent price is inherited by variants without an own price and used as fallback.
    price: price(context, byWeight["250"], taxRate),
    // List the product once (not once per weight) in listings and search.
    variantListingConfig: { displayParent: true },
    configuratorSettings: WEIGHT_VARIANTS.map((variant, index) => ({
      id: ids.configuratorSetting(row.productNumber, variant.option),
      optionId: ids.propertyOption("weight", variant.option),
      position: index + 1,
    })),
    children: WEIGHT_VARIANTS.map((variant) => ({
      id: ids.product(`${row.productNumber}-${variant.suffix}`),
      productNumber: `${row.productNumber}-${variant.suffix}`,
      stock: row.stock,
      price: price(context, byWeight[variant.suffix], taxRate),
      options: [{ id: ids.propertyOption("weight", variant.option) }],
      weight: variant.kg,
      // Unit price per kg (required in Germany by the Preisangabenverordnung).
      unitId: KILOGRAM_UNIT_ID,
      purchaseUnit: variant.kg,
      referenceUnit: 1,
    })),
  };
}

/**
 * Builds the complete, ordered list of sync operations. Pure function: no I/O,
 * so it can be unit-tested without a Shopware instance.
 */
export function buildSyncOperations(
  context: SeedContext,
  rows: ProductRow[],
  reviews: ReviewRow[] = [],
): SyncOperation[] {
  const parentIds = rows.map((row) => ids.product(row.productNumber));
  const byParent = [{ type: "equalsAny" as const, field: "productId", value: parentIds.join("|") }];

  return [
    { key: "unit", action: "upsert", entity: "unit", payload: [buildUnit(context)] },
    { key: "categories", action: "upsert", entity: "category", payload: buildCategories(context) },
    // Before the products, so their search keywords are built with this configuration.
    {
      key: "search-config",
      action: "upsert",
      entity: "product_search_config_field",
      payload: buildSearchConfigFields(context),
    },
    { key: "tags", action: "upsert", entity: "tag", payload: buildTags() },
    {
      key: "custom-fields",
      action: "upsert",
      entity: "custom_field_set",
      payload: [buildCustomFieldSet()],
    },
    {
      key: "property-groups",
      action: "upsert",
      entity: "property_group",
      payload: buildPropertyGroups(context),
    },
    // Upserts only add many-to-many assignments. Clearing them first makes removals
    // in the CSV (e.g. a dropped flavor) take effect on the next seed run.
    {
      key: "clear-product-properties",
      action: "delete",
      entity: "product_property",
      payload: [],
      criteria: byParent,
    },
    {
      key: "clear-product-tags",
      action: "delete",
      entity: "product_tag",
      payload: [],
      criteria: byParent,
    },
    {
      key: "clear-product-categories",
      action: "delete",
      entity: "product_category",
      payload: [],
      criteria: byParent,
    },
    {
      key: "products",
      action: "upsert",
      entity: "product",
      payload: rows.map((row) => buildProduct(context, row)),
    },
    // Upsert by stable ID: edits in reviews.json update the review, reviews
    // written in the admin are left alone.
    {
      key: "reviews",
      action: "upsert",
      entity: "product_review",
      payload: buildReviews(context, reviews),
    },
    // Replace the shipping method's price rows (installation default: always 0 €).
    {
      key: "clear-shipping-prices",
      action: "delete",
      entity: "shipping_method_price",
      payload: [],
      criteria: [{ type: "equalsAny", field: "shippingMethodId", value: context.shippingMethodId }],
    },
    {
      key: "shipping-prices",
      action: "upsert",
      entity: "shipping_method_price",
      payload: buildShippingPrices(context),
    },
    {
      key: "sales-channel",
      action: "upsert",
      entity: "sales_channel",
      payload: [
        { id: context.salesChannelId, navigationCategoryId: ids.category(CATEGORY_TREE.key) },
      ],
    },
  ];
}
