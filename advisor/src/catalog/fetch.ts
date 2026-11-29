import { createAPIClient } from "@shopware/api-client";
import type { operations } from "@shopware/api-client/store-api-types";
import {
  mapCategoryTree,
  mapProductDetail,
  type CategoryNode,
  type ProductDetail,
} from "@tidenbohne/catalog";

/** Store API maximum page size. */
const MAX_LIMIT = 100;

export interface ShopCatalog {
  products: ProductDetail[];
  categories: CategoryNode[];
}

/** Loads all parent products and the category tree from the Shopware Store API. */
export async function fetchCatalog(storeApiUrl: string, accessKey: string): Promise<ShopCatalog> {
  const client = createAPIClient<operations>({ baseURL: storeApiUrl, accessToken: accessKey });

  const navigation = await client.invoke("readNavigation post /navigation/{activeId}/{rootId}", {
    pathParams: { activeId: "main-navigation", rootId: "main-navigation" },
    body: { depth: 2 },
  });

  const products: ProductDetail[] = [];
  for (let page = 1; ; page++) {
    const { data } = await client.invoke("readProduct post /product", {
      body: {
        filter: [{ type: "equals", field: "parentId", value: null }],
        associations: { properties: { associations: { group: {} } }, tags: {} },
        limit: MAX_LIMIT,
        page,
      },
    });
    products.push(...data.elements.map((product) => mapProductDetail(product)));
    if (data.elements.length < MAX_LIMIT) break;
  }
  return { products, categories: mapCategoryTree(navigation.data) };
}
