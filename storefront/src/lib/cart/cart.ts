import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Schemas } from "@shopware/api-client/store-api-types";
import { createStoreClient, type StoreClient } from "../shopware/client";
import { mapCart, productIdsForSlugs } from "./mapper";
import { readContextToken, writeContextToken } from "./session";
import { EMPTY_CART, type Cart } from "./types";

/** URL slugs of products (catalog data, cached). */
async function getSlugs(productIds: string[]): Promise<Record<string, string>> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  if (productIds.length === 0) return {};
  const { data } = await createStoreClient().invoke("readProduct post /product", {
    body: {
      ids: productIds,
      limit: productIds.length,
      includes: { product: ["id", "translated"] },
    },
  });
  return Object.fromEntries(
    data.elements.map((product) => {
      const fields = (product.translated as unknown as { customFields?: Record<string, string> })
        ?.customFields;
      return [product.id, fields?.tidenbohne_slug ?? ""];
    }),
  );
}

export async function toCart(cart: Schemas["Cart"]): Promise<Cart> {
  return mapCart(cart, await getSlugs(productIdsForSlugs(cart).sort()));
}

/** The visitor's cart. Without a session cookie there is no cart yet (none is created). */
export async function getCart(): Promise<Cart> {
  const token = await readContextToken();
  if (!token) return EMPTY_CART;
  const { data } = await createStoreClient(token).invoke("readCart get /checkout/cart");
  return toCart(data);
}

/**
 * Runs a cart mutation with the visitor's session and stores a new context
 * token if Shopware issued one (first cart write, expired session).
 */
export async function withCartSession<T>(run: (client: StoreClient) => Promise<T>): Promise<T> {
  const token = await readContextToken();
  const client = createStoreClient(token);
  let issued: string | undefined;
  client.hook("onContextChanged", (newToken) => {
    issued = newToken;
  });
  const result = await run(client);
  if (issued && issued !== token) await writeContextToken(issued);
  return result;
}
