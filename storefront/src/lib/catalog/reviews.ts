import type { RatingSummary, Review } from "@tidenbohne/catalog";
import { summarizeRatings } from "@tidenbohne/catalog";

export interface FeaturedReview extends Review {
  product: { name: string; href: string };
}

/**
 * Reviews for the home page: the best rated and most recent ones, at most one
 * per product, plus the summary over all reviews of the shop.
 */
export function pickFeaturedReviews(
  reviews: FeaturedReview[],
  limit = 3,
): { summary?: RatingSummary; reviews: FeaturedReview[] } {
  const sorted = [...reviews].sort(
    (a, b) => b.rating - a.rating || b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
  );
  const seen = new Set<string>();
  const picked: FeaturedReview[] = [];
  for (const review of sorted) {
    if (seen.has(review.product.href)) continue;
    seen.add(review.product.href);
    picked.push(review);
    if (picked.length === limit) break;
  }
  return { summary: summarizeRatings(reviews.map((review) => review.rating)), reviews: picked };
}
