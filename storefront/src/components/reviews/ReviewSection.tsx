import type { RatingSummary, Review } from "@tidenbohne/catalog";
import { Rating } from "@/components/ui/Rating";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ReviewCard } from "./ReviewCard";

type SectionReview = Review & { product?: { name: string; href: string } };

/**
 * Reviews block on the home and product page: heading with the average,
 * three cards side by side from lg. Hidden without reviews. As long as there
 * are example reviews, a notice above the cards says so.
 */
export function ReviewSection({
  id,
  eyebrow,
  summary,
  reviews,
}: {
  id: string;
  eyebrow: string;
  summary?: RatingSummary;
  reviews: SectionReview[];
}) {
  if (reviews.length === 0 || !summary) return null;
  const average = summary.average.toLocaleString("de-DE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid gap-8 rounded-xl bg-surface px-6 py-10 lg:p-16"
    >
      <Reveal>
        <SectionHeading
          eyebrow={eyebrow}
          title={`${average} von 5`}
          titleId={`${id}-title`}
          action={<Rating value={summary.average} count={summary.count} size={18} />}
        />
        {reviews.some((review) => review.example) && (
          <p className="-mt-4 rounded-lg bg-warning-soft p-4 text-body-sm text-ink">
            <strong className="text-warning">Beispielbewertungen:</strong> Tidenbohne ist ein
            Demo-Shop ohne echte Kundinnen und Kunden. Diese Bewertungen sind ausgedachte Beispiele.
          </p>
        )}
      </Reveal>
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {reviews.map((review, index) => (
          <Reveal as="li" key={review.id} delay={index * 80}>
            <ReviewCard
              quote={review.quote}
              name={review.name}
              meta={review.meta}
              rating={review.rating}
              example={review.example}
              product={review.product}
            />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
