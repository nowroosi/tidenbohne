import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ProductDetail } from "@tidenbohne/catalog";
import { buildDocument, contentHash } from "./document.js";

const product: ProductDetail = {
  id: "p1",
  cartItemId: "v1",
  kind: "coffee",
  productNumber: "TB-DEC-001",
  slug: "ebbe-decaf-espresso",
  name: "Ebbe Decaf Espresso",
  flavor: ["Schokolade", "Karamell"],
  roastLevel: "mittel",
  acidity: "niedrig",
  price: { amount: 11.5, unitPrice: { amount: 46, unit: "kg" }, content: "250 g" },
  available: true,
  hasVariants: true,
  badges: [],
  descriptionHtml: "<p>Entkoffeinierter Espresso &amp; mehr.</p>",
  categoryIds: [],
  brewing: ["Siebträger", "Vollautomat"],
  origin: ["Kolumbien"],
  taste: { acidity: 2, roast: 3 },
  variants: [],
};

describe("buildDocument", () => {
  it("describes the product with properties and plain-text description", () => {
    assert.equal(
      buildDocument(product, true),
      "Ebbe Decaf Espresso. Kaffee, entkoffeiniert. Röstgrad: mittel. Säure: niedrig. Geschmack: Schokolade, Karamell. " +
        "Herkunft: Kolumbien. Zubereitung: Siebträger, Vollautomat. Entkoffeinierter Espresso & mehr.",
    );
  });

  it("leaves out price and availability (hard filters, change often)", () => {
    const document = buildDocument(product, false);
    assert.doesNotMatch(document, /11,50|11\.5|€|verfügbar|Lager/);
    assert.equal(
      buildDocument({ ...product, available: false, price: { amount: 99 } }, false),
      document,
    );
  });
});

describe("contentHash", () => {
  it("changes with the text and with the embedding model", () => {
    const a = contentHash("text", "model-a");
    assert.equal(a, contentHash("text", "model-a"));
    assert.notEqual(a, contentHash("text!", "model-a"));
    assert.notEqual(a, contentHash("text", "model-b"));
  });
});
