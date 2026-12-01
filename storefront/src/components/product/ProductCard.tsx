import Link from "next/link";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { Badge } from "@/components/ui/Badge";
import { Rating } from "@/components/ui/Rating";
import type { ProductSummary } from "@tidenbohne/catalog";
import { cx } from "@/lib/cx";
import { PriceTag } from "./PriceTag";
import { ProductVisual } from "./ProductVisual";

/**
 * Product card (design system: ProductCard). The name links the whole card;
 * the cart button stays separately reachable. The rating shows only when the
 * product has reviews; the wishlist heart is not shown (see backlog).
 */
export function ProductCard({
  product,
  headingLevel = "h3",
}: {
  product: ProductSummary;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  const soldOut = !product.available;
  const optionLabel = product.price.content;
  return (
    <article
      className={cx(
        "group/card relative flex h-full flex-col gap-4 rounded-lg border border-border bg-surface-raised px-3 pt-3 pb-4 text-ink",
        "transition-[box-shadow,border-color,translate] duration-(--duration-base) ease-(--ease-out)",
        "hover:-translate-y-[3px] hover:border-border-strong hover:shadow-sm",
      )}
    >
      <div className="relative">
        <ProductVisual
          name={product.name}
          kind={product.kind}
          roastLevel={product.roastLevel}
          content={optionLabel}
          avoidHarbor={product.badges.includes("Neu")}
          className={soldOut ? "opacity-55" : undefined}
        />
        {(product.badges.length > 0 || soldOut) && (
          <div className="absolute top-3 left-3 flex gap-1">
            {product.badges.slice(0, soldOut ? 1 : 2).map((badge) => (
              <Badge key={badge} tone={badge === "Neu" ? "neu" : "bestseller"}>
                {badge}
              </Badge>
            ))}
            {soldOut && <Badge>Ausverkauft</Badge>}
          </div>
        )}
      </div>
      <div className="grid flex-1 content-start gap-1 px-1">
        <Heading className="font-serif text-h4">
          <Link
            href={`/produkt/${product.slug}`}
            className="after:absolute after:inset-0 after:rounded-lg after:content-[''] focus-visible:outline-none focus-visible:after:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--focus)]"
          >
            {product.name}
          </Link>
        </Heading>
        {product.flavor.length > 0 && (
          <p className="text-body-sm text-ink-muted">
            <span className="sr-only">Geschmack: </span>
            {product.flavor.join(" · ")}
          </p>
        )}
        {product.rating && (
          <Rating value={product.rating.average} count={product.rating.count} className="mt-1" />
        )}
      </div>
      <div className="relative z-10 grid gap-3 px-1">
        <PriceTag price={product.price} inline />
        <AddToCartButton
          productId={product.cartItemId}
          label={optionLabel ? `${product.name}, ${optionLabel}` : product.name}
          available={!soldOut}
          compact
        />
      </div>
    </article>
  );
}

export function ProductGrid({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <ul
      className={cx(
        "grid grid-cols-2 gap-4 md:gap-6",
        wide ? "lg:grid-cols-3 xl:grid-cols-4" : "lg:grid-cols-3",
      )}
    >
      {children}
    </ul>
  );
}
