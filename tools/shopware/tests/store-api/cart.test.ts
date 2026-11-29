import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ids } from "../../src/ids.js";
import { createStoreClient, loadCatalog } from "./helpers.js";

describe("cart", () => {
  it("adds, updates and removes a variant line item", async () => {
    const client = createStoreClient();
    const catalog = await loadCatalog();
    const price250 = catalog.find((p) => p.productNumber === "TB-ESP-001")!.prices.byWeight!["250"];
    const variantId = ids.product("TB-ESP-001-250");

    const added = await client.invoke("addLineItem post /checkout/cart/line-item", {
      body: { items: [{ id: variantId, referencedId: variantId, type: "product", quantity: 2 }] },
    });
    assert.equal(added.data.lineItems?.length, 1);
    assert.equal(added.data.price.positionPrice, Number((price250 * 2).toFixed(2)));

    // The session (context token) must be kept between requests.
    const read = await client.invoke("readCart get /checkout/cart");
    assert.equal(read.data.lineItems?.[0]?.quantity, 2);

    const updated = await client.invoke("updateLineItem patch /checkout/cart/line-item", {
      body: { items: [{ id: variantId, quantity: 3 }] },
    });
    assert.equal(updated.data.price.positionPrice, Number((price250 * 3).toFixed(2)));

    const removed = await client.invoke("removeLineItem post /checkout/cart/line-item/delete", {
      body: { ids: [variantId] },
    });
    assert.equal(removed.data.lineItems?.length ?? 0, 0);
  });

  it("rejects an out-of-stock product with a cart error", async () => {
    const client = createStoreClient();
    const catalog = await loadCatalog();
    const soldOut = catalog.find((p) => p.stock === 0 && p.type === "accessory")!;
    const id = ids.product(soldOut.productNumber);

    const { data } = await client.invoke("addLineItem post /checkout/cart/line-item", {
      body: { items: [{ id, referencedId: id, type: "product", quantity: 1 }] },
    });
    assert.equal(data.lineItems?.length ?? 0, 0);
    assert.ok(Object.keys(data.errors ?? {}).length > 0, "cart reports an error");
  });

  it("keeps carts of different sessions separate", async () => {
    const first = createStoreClient();
    const second = createStoreClient();
    const id = ids.product("TB-ACC-005");
    await first.invoke("addLineItem post /checkout/cart/line-item", {
      body: { items: [{ id, referencedId: id, type: "product", quantity: 1 }] },
    });
    const { data } = await second.invoke("readCart get /checkout/cart");
    assert.equal(data.lineItems?.length ?? 0, 0);
  });
});
