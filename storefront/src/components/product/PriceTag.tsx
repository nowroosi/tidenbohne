import { formatBasePriceLine, formatPrice } from "@/lib/catalog/format";
import type { Price } from "@/lib/catalog/types";
import { cx } from "@/lib/cx";

/** Price with the base price line next to it, always (PAngV; design system: Preise). */
export function PriceTag({
  price,
  size = "md",
  inline,
}: {
  price: Price;
  size?: "md" | "lg";
  inline?: boolean;
}) {
  const base = formatBasePriceLine(price);
  return (
    <div
      className={cx(
        "tabular flex",
        // Inline (price left, base price right) from sm; stacked in narrow cards.
        inline
          ? "flex-col sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-2"
          : "flex-col",
      )}
    >
      <span className={size === "lg" ? "text-[28px] leading-[34px] font-bold" : "text-price"}>
        {formatPrice(price.amount)}
      </span>
      {base && (
        <span
          className={cx(
            "whitespace-nowrap text-ink-muted",
            size === "lg" ? "text-body-sm" : "text-caption",
          )}
        >
          {base}
        </span>
      )}
    </div>
  );
}
