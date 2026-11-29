import type { ProductKind } from "@/lib/catalog/types";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { ProductImage, type ProductImageTone } from "./ProductImage";

/** Pouch tint by roast level, so the grid is varied but meaningful. */
const TONE_BY_ROAST: Record<string, ProductImageTone> = {
  hell: "harbor",
  mittel: "neutral",
  dunkel: "coffee",
};

interface ProductVisualProps {
  name: string;
  kind: ProductKind;
  roastLevel?: string;
  content?: string;
  tall?: boolean;
  /** Small thumbnails (cart): small radius. */
  compact?: boolean;
  /** Explicit corner radius (product page gallery: lg). */
  radius?: "sm" | "md" | "lg";
  /** Show the "Foto: …" placeholder label (product page); cards show the name below anyway. */
  showPhotoLabel?: boolean;
  /**
   * The "Neu" badge is primary-soft, like the harbor ground: on it the badge
   * would disappear, so such products use the neutral ground (proposal, see
   * docs/design-system.md).
   */
  avoidHarbor?: boolean;
  className?: string;
}

/**
 * Product picture until real photos exist: coffee and tasting sets as the
 * kraft pouch (ProductImage), equipment as a square PhotoSlot – a pouch
 * would misrepresent a grinder. Real photos replace both 1:1.
 */
export function ProductVisual({
  name,
  kind,
  roastLevel,
  content,
  tall,
  compact,
  radius,
  showPhotoLabel,
  avoidHarbor,
  className,
}: ProductVisualProps) {
  if (kind === "accessory") {
    return (
      <PhotoSlot
        label={name}
        art="cup"
        tone="kraft"
        ratio={tall ? "portrait" : "square"}
        radius={radius ?? (compact ? "sm" : "md")}
        hideLabel={!showPhotoLabel}
        className={className}
      />
    );
  }
  return (
    <ProductImage
      name={name}
      tone={
        roastLevel && !(avoidHarbor && TONE_BY_ROAST[roastLevel] === "harbor")
          ? TONE_BY_ROAST[roastLevel]
          : "neutral"
      }
      content={content}
      tall={tall}
      radius={radius ?? (compact ? "sm" : "md")}
      className={className}
    />
  );
}
