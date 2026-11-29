import { cx } from "@/lib/cx";
import { Icon } from "./Icon";
import type { IconName } from "./icons";

export type Benefit = [icon: IconName, title: string, text: string];

/** Benefits with round primary-soft icons (design system: BenefitList). Mobile stacked. */
export function BenefitList({ items, columns }: { items: Benefit[]; columns?: 2 | 3 | 4 }) {
  return (
    <ul
      className={cx(
        "m-0 grid list-none gap-4 p-0",
        columns === 4
          ? "md:grid-cols-2 lg:grid-cols-4"
          : columns === 2
            ? "sm:grid-cols-2"
            : "md:grid-cols-3",
      )}
    >
      {items.map(([icon, title, text]) => (
        <li key={title} className="flex items-center gap-4">
          <span className="inline-flex size-[52px] flex-none items-center justify-center rounded-full bg-primary-soft text-primary">
            <Icon name={icon} size={24} />
          </span>
          <div>
            <b className="block text-label font-bold">{title}</b>
            <span className="text-body-sm text-ink-muted">{text}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
