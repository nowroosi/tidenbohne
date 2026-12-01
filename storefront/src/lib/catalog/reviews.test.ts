import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pickFeaturedReviews, type FeaturedReview } from "./reviews";

const review = (id: string, product: string, rating: number, date: string): FeaturedReview => ({
  id,
  name: "Jana K.",
  quote: "…",
  rating,
  date,
  example: true,
  product: { name: product, href: `/produkt/${product}` },
});

describe("pickFeaturedReviews", () => {
  it("prefers high ratings and recent dates, one review per product", () => {
    const { reviews, summary } = pickFeaturedReviews([
      review("a", "alster", 5, "2026-10-01"),
      review("b", "alster", 5, "2026-11-01"),
      review("c", "elbe", 4, "2026-11-20"),
      review("d", "moin", 5, "2026-09-01"),
      review("e", "kenia", 3, "2026-11-29"),
    ]);
    assert.deepEqual(
      reviews.map((r) => r.id),
      ["b", "d", "c"],
    );
    assert.deepEqual(summary, { average: 4.4, count: 5 });
  });

  it("returns nothing without reviews", () => {
    assert.deepEqual(pickFeaturedReviews([]), { summary: undefined, reviews: [] });
  });
});
