import { Icon } from "./Icon";

/**
 * Slow running band in primary (design system: Marquee): 40s per loop, at
 * most once per page, stands still with prefers-reduced-motion. Screen
 * readers hear the list once.
 */
export function Marquee({ items }: { items: string[] }) {
  const row = items.map((item) => (
    <span
      key={item}
      className="inline-flex items-center gap-8 font-serif text-h3 whitespace-nowrap"
    >
      {item}
      <Icon name="bean" size={20} className="opacity-70" />
    </span>
  ));
  return (
    <div
      role="img"
      aria-label={items.join(", ")}
      className="overflow-hidden bg-primary py-4 text-on-primary"
    >
      <div aria-hidden="true" className="flex w-max animate-[tb-marquee_40s_linear_infinite] gap-8">
        {row}
        {row}
      </div>
    </div>
  );
}
