import type { ProductRow } from "./products-csv.js";

/**
 * Example reviews from data/reviews.json. Tidenbohne is a demo shop without
 * customers, so the reviews are written examples: they are flagged as such in
 * Shopware (custom field) and labeled "Beispiel" in the storefront.
 */
export interface ReviewRow {
  productNumber: string;
  /** Stable position within the product; part of the review ID. */
  index: number;
  name: string;
  /** Brewing method of the reviewer, one of the product's brewing options. */
  brewing: string;
  points: number;
  /** ISO date, e.g. "2026-10-12". */
  date: string;
  title: string;
  text: string;
}

type RawReview = Omit<ReviewRow, "productNumber" | "index">;

/** Validates the reviews against the catalog; throws with every problem listed. */
export function parseReviews(json: string, products: ProductRow[]): ReviewRow[] {
  const raw = JSON.parse(json) as Record<string, RawReview[]>;
  const byNumber = new Map(products.map((product) => [product.productNumber, product]));
  const errors: string[] = [];
  const reviews: ReviewRow[] = [];
  for (const [productNumber, entries] of Object.entries(raw)) {
    const product = byNumber.get(productNumber);
    if (!product) {
      errors.push(`${productNumber}: unknown product`);
      continue;
    }
    entries.forEach((entry, index) => {
      const where = `${productNumber}[${index}]`;
      if (!Number.isInteger(entry.points) || entry.points < 1 || entry.points > 5) {
        errors.push(`${where}: points must be 1–5`);
      }
      if (!product.properties.brewing.includes(entry.brewing)) {
        errors.push(`${where}: brewing "${entry.brewing}" is not a brewing method of the product`);
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || Number.isNaN(Date.parse(entry.date))) {
        errors.push(`${where}: date must be YYYY-MM-DD`);
      }
      for (const field of ["name", "title", "text"] as const) {
        if (!entry[field]?.trim()) errors.push(`${where}: ${field} is empty`);
      }
      reviews.push({ ...entry, productNumber, index });
    });
  }
  if (errors.length > 0) throw new Error(`reviews.json is invalid:\n${errors.join("\n")}`);
  return reviews;
}
