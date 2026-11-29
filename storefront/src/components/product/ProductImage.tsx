import { cx } from "@/lib/cx";
import LOGO from "../brand/logo-parts.json";

export type ProductImageTone = "harbor" | "coffee" | "neutral";

const GROUND: Record<ProductImageTone, string> = {
  harbor: "fill-primary-soft",
  coffee: "fill-coffee-soft",
  neutral: "fill-surface",
};

interface ProductImageProps {
  name: string;
  /** Corner radius; radius-md by default (design system: product images in cards). */
  radius?: "sm" | "md" | "lg";
  tone?: ProductImageTone;
  /** Content shown on the label, e.g. "250 g". Omit when the picture is not tied to one size. */
  content?: string;
  tall?: boolean;
  className?: string;
}

/**
 * Kraft pouch placeholder until real product photos exist (design system:
 * ProductImage). Drawing copied from the design system; colors are the
 * pack-* tokens, which stay the same in both themes like a photo.
 */
/** Label band is 148 units wide; keep the name inside it (Fraunces ≈ 0.55em per glyph). */
function nameFontSize(name: string): number {
  return Math.max(9, Math.min(20, Math.floor(132 / (name.length * 0.55))));
}

export function ProductImage({
  name,
  tone = "neutral",
  content,
  tall,
  radius = "md",
  className,
}: ProductImageProps) {
  return (
    <span
      role="img"
      aria-label={`Kraftpapier-Beutel ${name}`}
      className={cx(
        "relative block w-full overflow-hidden bg-surface",
        { sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg" }[radius],
        tall ? "aspect-[4/5]" : "aspect-square",
        className,
      )}
    >
      <svg
        viewBox={tall ? "0 -25 400 500" : "0 0 400 400"}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="block size-full transition-transform duration-(--duration-base) ease-(--ease-out) group-hover/card:scale-[1.04]"
      >
        <rect className={GROUND[tone]} x="0" y="-60" width="400" height="560" />
        <ellipse className="fill-ink opacity-[0.08]" cx="200" cy="356" rx="104" ry="10" />
        <path
          className="fill-pack-kraft"
          d="M128 64 L272 64 L280 98 Q290 230 286 342 Q286 352 276 352 L124 352 Q114 352 114 342 Q110 230 120 98 Z"
        />
        <path className="fill-pack-shade opacity-55" d="M128 64 L272 64 L276 84 L124 84 Z" />
        <path
          className="fill-pack-shade opacity-55"
          d="M246 98 L280 98 Q290 230 286 342 Q286 352 276 352 L262 352 Q266 230 254 98 Z"
        />
        <circle className="fill-pack-shade" cx="200" cy="112" r="7" />
        <rect className="fill-pack-label" x="126" y="168" width="148" height="132" rx="4" />
        <g transform="translate(184 184) scale(0.5)">
          <path className="fill-pack-paper" d={LOGO.iBean} />
          <path className="fill-pack-label" d={LOGO.iCrease} />
        </g>
        <text
          className="fill-pack-paper font-serif font-semibold"
          x="200"
          y="252"
          textAnchor="middle"
          fontSize={nameFontSize(name)}
        >
          {name}
        </text>
        <text
          className="fill-pack-paper font-sans font-semibold tracking-[0.14em] opacity-85"
          x="200"
          y="276"
          textAnchor="middle"
          fontSize="8"
        >
          {content ? `TIDENBOHNE · ${content.toUpperCase()}` : "TIDENBOHNE"}
        </text>
        <ellipse
          className="fill-coffee"
          cx="96"
          cy="350"
          rx="9"
          ry="6"
          transform="rotate(-20 96 350)"
        />
        <ellipse
          className="fill-coffee"
          cx="314"
          cy="346"
          rx="9"
          ry="6"
          transform="rotate(25 314 346)"
        />
        <ellipse
          className="fill-coffee"
          cx="300"
          cy="356"
          rx="8"
          ry="5.5"
          transform="rotate(-10 300 356)"
        />
      </svg>
    </span>
  );
}
