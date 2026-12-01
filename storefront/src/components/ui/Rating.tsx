import { cx } from "@/lib/cx";
import { Icon } from "./Icon";

/** Star size per context (design system: 13px cards, 18px product page, 12px chat). */
export type RatingSize = 12 | 13 | 18;

const TEXT: Record<RatingSize, string> = {
  12: "text-caption",
  13: "text-body-sm",
  18: "text-body",
};

const STARS = [0, 1, 2, 3, 4];

const formatAverage = (value: number) =>
  value.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function ratingLabel(value: number, count?: number) {
  const stars = `${formatAverage(value)} von 5 Sternen`;
  if (count === undefined) return stars;
  return `${stars}, ${count} ${count === 1 ? "Bewertung" : "Bewertungen"}`;
}

/**
 * Star rating in brass with average and count, e.g. "★★★★★ 4,8 (214)"
 * (design system: Rating). The stars are graphics only; the accessible name
 * carries value and count. Partial stars are drawn by clipping the filled row.
 */
export function Rating({
  value,
  count,
  size = 13,
  showValue = true,
  className,
}: {
  value: number;
  count?: number;
  size?: RatingSize;
  /** A single review shows only its stars. */
  showValue?: boolean;
  className?: string;
}) {
  const percent = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span
      role="img"
      aria-label={ratingLabel(value, count)}
      className={cx("inline-flex items-center gap-1 text-ink", TEXT[size], className)}
    >
      <span className="relative inline-flex text-brass">
        {STARS.map((star) => (
          <Icon key={star} name="star" size={size} />
        ))}
        <span
          className="absolute inset-y-0 left-0 inline-flex overflow-hidden"
          style={{ width: `${percent}%` }}
        >
          {STARS.map((star) => (
            <Icon key={star} name="star" size={size} fill="currentColor" />
          ))}
        </span>
      </span>
      {showValue && <span className="tabular font-semibold">{formatAverage(value)}</span>}
      {showValue && count !== undefined && <span className="text-ink-muted">({count})</span>}
    </span>
  );
}
