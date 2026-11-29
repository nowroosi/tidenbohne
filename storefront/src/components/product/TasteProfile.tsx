import type { TasteProfile as Taste } from "@tidenbohne/catalog";
import { cx } from "@/lib/cx";

// Labels per level from the design system (TasteProfile).
const WORDS = {
  acidity: ["sehr mild", "mild", "ausgewogen", "lebendig", "fruchtig"],
  roast: ["sehr hell", "hell", "mittel", "dunkel", "sehr dunkel"],
} as const;

function Bean({ on }: { on: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={on ? "text-primary" : "text-border-strong"}
    >
      <path
        d="M12 3.5c4.2 0 7 3.8 7 8.5s-2.8 8.5-7 8.5-7-3.8-7-8.5 2.8-8.5 7-8.5z"
        fill={on ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M12 3.5c-2 2.6-2 5.4 0 8.5s2 5.9 0 8.5"
        fill="none"
        stroke={on ? "var(--surface-raised)" : "currentColor"}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Taste profile with five beans per row (design system: TasteProfile).
 * "Körper" is omitted until the catalog has data for it (see backlog).
 */
export function TasteProfile({ taste, compact }: { taste: Taste; compact?: boolean }) {
  const rows = (
    [
      ["Säure", "acidity", taste.acidity],
      ["Röstung", "roast", taste.roast],
    ] as const
  ).filter(([, , value]) => typeof value === "number");
  if (rows.length === 0) return null;
  return (
    <dl className={cx("m-0 grid", compact ? "gap-2" : "gap-3")}>
      {rows.map(([label, key, value]) => {
        const word = WORDS[key][(value as number) - 1];
        return (
          <div
            key={key}
            className={cx(
              "grid items-center",
              compact ? "grid-cols-[64px_auto] gap-3" : "grid-cols-[84px_auto_1fr] gap-4",
            )}
          >
            <dt className={compact ? "text-[13px] font-medium text-ink-muted" : "text-label"}>
              {label}
            </dt>
            <dd className="contents">
              <span
                role="img"
                aria-label={`${label}: ${value} von 5, ${word}`}
                className="inline-flex gap-1.5"
              >
                {[1, 2, 3, 4, 5].map((i) => (
                  <Bean key={i} on={i <= (value as number)} />
                ))}
              </span>
              {!compact && (
                <span aria-hidden="true" className="text-body-sm text-ink-muted">
                  {word}
                </span>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
