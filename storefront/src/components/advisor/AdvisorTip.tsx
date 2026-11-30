import Link from "next/link";
import type { ProductSummary } from "@tidenbohne/catalog";
import { ProductVisual } from "@/components/product/ProductVisual";
import { AdvisorMark } from "./parts";

/** Small advisor tip card next to the hero photo (design system: AdvisorTip). */
export function AdvisorTip({ product, text }: { product: ProductSummary; text: string }) {
  return (
    <div className="grid max-w-[340px] grid-cols-[72px_1fr] items-center gap-3 rounded-lg bg-surface-raised p-3 shadow-md">
      <ProductVisual
        name={product.name}
        kind={product.kind}
        roastLevel={product.roastLevel}
        compact
      />
      <div className="grid gap-0.5">
        <span className="flex items-center gap-2 text-caption font-bold text-primary">
          <AdvisorMark size="sm" />
          Tipp vom Berater
        </span>
        <Link
          href={`/produkt/${product.slug}`}
          className="font-serif text-[17px] leading-[22px] font-semibold hover:underline focus-visible:focus-ring"
        >
          {product.name}
        </Link>
        <span className="text-body-sm text-ink-muted">{text}</span>
      </div>
    </div>
  );
}
