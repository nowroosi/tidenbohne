"use server";

import { toCart, withCartSession } from "./cart";
import type { Cart } from "./types";

export type CartResult = { ok: true; cart: Cart } | { ok: false; error: string };

const ID = /^[0-9a-f]{32}$/;
const MAX_QUANTITY = 99;
const GENERIC_ERROR = "Das hat leider nicht geklappt. Versuch es bitte noch einmal.";

function validQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
}

export async function addToCart(productId: string, quantity = 1): Promise<CartResult> {
  if (!ID.test(productId) || !validQuantity(quantity)) return { ok: false, error: GENERIC_ERROR };
  try {
    const cart = await withCartSession(async (client) => {
      const { data } = await client.invoke("addLineItem post /checkout/cart/line-item", {
        body: { items: [{ id: productId, referencedId: productId, type: "product", quantity }] },
      });
      return data;
    });
    return { ok: true, cart: await toCart(cart) };
  } catch {
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function updateCartItem(lineItemId: string, quantity: number): Promise<CartResult> {
  if (!ID.test(lineItemId) || !validQuantity(quantity)) return { ok: false, error: GENERIC_ERROR };
  try {
    const cart = await withCartSession(async (client) => {
      const { data } = await client.invoke("updateLineItem patch /checkout/cart/line-item", {
        body: { items: [{ id: lineItemId, quantity }] },
      });
      return data;
    });
    return { ok: true, cart: await toCart(cart) };
  } catch {
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function removeCartItem(lineItemId: string): Promise<CartResult> {
  if (!ID.test(lineItemId)) return { ok: false, error: GENERIC_ERROR };
  try {
    const cart = await withCartSession(async (client) => {
      const { data } = await client.invoke("removeLineItem post /checkout/cart/line-item/delete", {
        body: { ids: [lineItemId] },
      });
      return data;
    });
    return { ok: true, cart: await toCart(cart) };
  } catch {
    return { ok: false, error: GENERIC_ERROR };
  }
}
