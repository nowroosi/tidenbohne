import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Rating } from "@/components/ui/Rating";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/**
 * Review card (design system: ReviewCard): stars, quote in Fraunces, initials
 * avatar, name and brewing method. Example reviews of the demo shop carry a
 * "Beispiel" badge, so even a single card read on its own is not mistaken for
 * a customer review.
 */
export function ReviewCard({
  quote,
  name,
  meta,
  rating,
  example,
  product,
}: {
  quote: string;
  name: string;
  meta?: string;
  rating: number;
  example?: boolean;
  /** On the home page: the reviewed product. */
  product?: { name: string; href: string };
}) {
  return (
    <figure className="flex h-full flex-col gap-4 rounded-lg border border-border bg-surface-raised p-6 text-ink">
      <div className="flex items-center justify-between gap-3">
        <Rating value={rating} size={18} showValue={false} />
        {example && <Badge>Beispiel</Badge>}
      </div>
      <blockquote className="flex-1 font-serif text-body-lg">„{quote}“</blockquote>
      <figcaption className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex size-10 flex-none items-center justify-center rounded-full bg-primary-soft text-label text-primary"
        >
          {initials(name)}
        </span>
        <span className="grid">
          <span className="text-label">{name}</span>
          {(meta || product) && (
            <span className="text-body-sm text-ink-muted">
              {meta}
              {meta && product && " · "}
              {product && (
                <Link
                  href={product.href}
                  className="text-primary underline underline-offset-4 focus-visible:focus-ring"
                >
                  {product.name}
                </Link>
              )}
            </span>
          )}
        </span>
      </figcaption>
    </figure>
  );
}
