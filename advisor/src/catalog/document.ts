import { createHash } from "node:crypto";
import type { ProductDetail } from "@tidenbohne/catalog";

const KIND_LABEL: Record<ProductDetail["kind"], string> = {
  coffee: "Kaffee",
  bundle: "Probierpaket",
  accessory: "Zubehör",
};

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Text that represents a product for semantic search. Price and availability
 * are deliberately left out: they change often and are hard filters in SQL.
 */
export function buildDocument(product: ProductDetail, decaf: boolean): string {
  const parts = [
    `${product.name}.`,
    `${KIND_LABEL[product.kind]}${decaf ? ", entkoffeiniert" : ""}.`,
    product.roastLevel && `Röstgrad: ${product.roastLevel}.`,
    product.acidity && `Säure: ${product.acidity}.`,
    product.flavor.length > 0 && `Geschmack: ${product.flavor.join(", ")}.`,
    product.origin.length > 0 && `Herkunft: ${product.origin.join(", ")}.`,
    product.brewing.length > 0 && `Zubereitung: ${product.brewing.join(", ")}.`,
    stripHtml(product.descriptionHtml),
  ];
  return parts.filter(Boolean).join(" ");
}

/** Changes when the text or the embedding model changes. */
export function contentHash(document: string, model: string): string {
  return createHash("sha256").update(`${model}\n${document}`).digest("hex");
}
