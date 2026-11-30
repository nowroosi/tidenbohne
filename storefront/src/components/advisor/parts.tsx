"use client";

import Link from "next/link";
import type { AdvisorResponse, ProductSummary } from "@tidenbohne/catalog";
import { formatPrice } from "@tidenbohne/catalog";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { ProductVisual } from "@/components/product/ProductVisual";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";

/** Starter questions (design system: AdvisorHero / AdvisorChat). */
export const ADVISOR_SUGGESTIONS = ["Mild & schokoladig", "Für Siebträger", "Unter 15 €"];

/** Round mark with the advisor icon; the advisor icon belongs to the advisor alone. */
export function AdvisorMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex flex-none items-center justify-center rounded-full",
        size === "lg" ? "size-10 bg-on-primary text-primary" : "bg-primary text-on-primary",
        size === "sm" ? "size-[26px]" : size === "md" ? "size-8" : "",
      )}
    >
      <Icon name="advisor" size={size === "lg" ? 22 : size === "sm" ? 14 : 17} />
    </span>
  );
}

export function SuggestionChips({
  items,
  onPick,
  className,
}: {
  items: string[];
  onPick: (text: string) => void;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-wrap gap-2", className)}>
      {items.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onPick(item)}
          className="inline-flex h-10 flex-none cursor-pointer items-center rounded-full border-[1.5px] border-border-strong bg-surface-raised px-5 text-label font-medium whitespace-nowrap text-ink hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:focus-ring"
        >
          {item}
        </button>
      ))}
    </div>
  );
}

/** Small recommendation card in the chat (design system: AdvisorProductCard). */
export function AdvisorProductCard({ product }: { product: ProductSummary }) {
  const label = product.price.content ? `${product.name}, ${product.price.content}` : product.name;
  return (
    <article className="grid content-start gap-2 rounded-lg border border-border bg-surface-raised px-2 pt-2 pb-3">
      <ProductVisual
        name={product.name}
        kind={product.kind}
        roastLevel={product.roastLevel}
        content={product.price.content}
      />
      <div className="grid gap-0.5 px-1">
        <h3 className="font-serif text-body leading-[22px] font-semibold">
          <Link
            href={`/produkt/${product.slug}`}
            className="hover:underline hover:underline-offset-[3px] focus-visible:focus-ring"
          >
            {product.name}
          </Link>
        </h3>
        <span className="tabular text-label font-bold">
          {product.hasVariants ? "ab " : ""}
          {formatPrice(product.price.amount)}
        </span>
        {product.price.content && (
          <span className="text-caption text-ink-muted">
            {product.price.content}
            {product.price.unitPrice
              ? ` · ${formatPrice(product.price.unitPrice.amount)}/${product.price.unitPrice.unit}`
              : ""}
          </span>
        )}
      </div>
      <div className="px-1 pt-1">
        <AddToCartButton
          productId={product.cartItemId}
          label={label}
          available={product.available}
          size="sm"
          short
        />
      </div>
    </article>
  );
}

/** "Nothing fits" (design system: AdvisorNoMatch): honest reason, max. three alternatives, contact. */
export function AdvisorNoMatch({
  alternatives,
}: {
  alternatives: NonNullable<AdvisorResponse["noMatch"]>["alternatives"];
}) {
  return (
    <div className="grid gap-3 rounded-lg bg-coffee-soft p-4">
      {alternatives.length > 0 && (
        <>
          <p className="text-body-sm text-ink-muted">
            Vielleicht gefällt dir eine dieser Alternativen:
          </p>
          <div className="flex flex-wrap gap-2">
            {alternatives.slice(0, 3).map((alternative) => (
              <Link
                key={alternative.href}
                href={alternative.href}
                className="inline-flex h-10 items-center rounded-full border-[1.5px] border-border-strong bg-surface-raised px-4 text-body-sm font-medium hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:focus-ring"
              >
                {alternative.label}
              </Link>
            ))}
          </div>
        </>
      )}
      <p className="text-body-sm">
        Oder frag direkt unsere Röster:{" "}
        <Link
          href="/kontakt"
          className="font-bold text-primary underline underline-offset-[3px] focus-visible:focus-ring"
        >
          Kontakt
        </Link>
      </p>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div role="status" aria-label="Der Berater schreibt" className="flex items-start gap-2">
      <AdvisorMark />
      <span
        aria-hidden="true"
        className="inline-flex gap-1 rounded-lg rounded-tl-sm border border-border bg-surface-raised p-4"
      >
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            style={{ animationDelay: `${delay}ms` }}
            className="size-[7px] animate-[tb-dot_1.2s_infinite] rounded-full bg-primary opacity-30 motion-reduce:animate-none motion-reduce:opacity-70"
          />
        ))}
      </span>
    </div>
  );
}

/** Required transparency note (EU AI Act): the advisor is an AI and recommends from the range only. */
export function AiNote({ className }: { className?: string }) {
  return (
    <p
      className={cx(
        "inline-flex items-center gap-2 text-[13px] leading-[18px] text-ink-muted",
        className,
      )}
    >
      <Icon name="info" size={16} />
      KI-gestützt · empfiehlt nur aus unserem Sortiment · Antworten können ungenau sein
    </p>
  );
}
