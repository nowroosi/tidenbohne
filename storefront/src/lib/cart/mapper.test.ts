import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import type { Schemas } from "@shopware/api-client/store-api-types";
import { mapCart, productIdsForSlugs } from "./mapper";

/** Real Store API carts: coffee 2× 250 g, a tasting set, filter paper; and an out-of-stock add. */
const fixture = JSON.parse(readFileSync(join(__dirname, "__fixtures__", "cart.json"), "utf8")) as {
  cart: Schemas["Cart"];
  outOfStock: Schemas["Cart"];
};

describe("mapCart", () => {
  it("maps line items with option, kind, unit price and totals", () => {
    const parentId = (fixture.cart.lineItems?.[0]?.payload as { parentId: string }).parentId;
    const cart = mapCart(fixture.cart, { [parentId]: "speicherstadt-espresso" });

    assert.deepEqual(
      cart.items.map((i) => [i.name, i.option, i.kind, i.quantity, i.totalPrice]),
      [
        ["Speicherstadt Espresso", "250 g", "coffee", 2, 19.8],
        ["Probierpaket Hafenrundfahrt", undefined, "bundle", 1, 19.9],
        ["Filterpapier Größe 2 (100 Stück)", undefined, "accessory", 1, 5.9],
      ],
    );
    assert.equal(cart.items[0]?.href, "/produkt/speicherstadt-espresso");
    assert.deepEqual(cart.items[0]?.unitPrice, {
      amount: 9.9,
      unitPrice: { amount: 39.6, unit: "kg" },
      content: "250 g",
    });
    assert.equal(cart.count, 4);
    assert.equal(cart.subtotal, 45.6);
    assert.equal(cart.shipping, 0); // above 39 €
    assert.equal(cart.total, 45.6);
    assert.deepEqual(cart.messages, []);
  });

  it("turns Shopware cart errors into friendly messages", () => {
    const cart = mapCart(fixture.outOfStock);
    assert.equal(cart.items.length, 0);
    assert.deepEqual(cart.messages, [
      {
        key: "product-out-of-stock",
        tone: "danger",
        text: "Espressomühle Barkasse ist leider ausverkauft.",
      },
    ]);
  });

  it("collects parent product IDs for slug lookup", () => {
    const ids = productIdsForSlugs(fixture.cart);
    assert.equal(ids.length, 3);
  });
});
