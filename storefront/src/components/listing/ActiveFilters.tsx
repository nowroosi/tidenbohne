import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { FilterGroup } from "@tidenbohne/catalog";
import { listingHref } from "@/lib/catalog/url";

/** Active filters as removable chips above the grid, plus "Alle zurücksetzen". */
export function ActiveFilters({
  basePath,
  filters,
  sort,
  defaultSort,
}: {
  basePath: string;
  filters: FilterGroup[];
  sort: string;
  defaultSort: string;
}) {
  const active = filters.flatMap((group) =>
    group.options.filter((o) => o.selected).map((option) => ({ group, option })),
  );
  if (active.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Aktive Filter">
      {active.map(({ group, option }) => (
        <Link
          key={`${group.param}-${option.value}`}
          href={listingHref(basePath, filters, {
            sort,
            defaultSort,
            toggle: { param: group.param, value: option.value },
          })}
          scroll={false}
          aria-label={`Filter ${group.name}: ${option.name} entfernen`}
          className="inline-flex h-9 items-center gap-1 rounded-full bg-primary-soft pr-2 pl-4 text-body-sm font-semibold text-primary hover:bg-primary hover:text-on-primary focus-visible:focus-ring"
        >
          {option.name}
          <Icon name="close" size={16} />
        </Link>
      ))}
      <Link
        href={listingHref(basePath, filters, { sort, defaultSort, clear: true })}
        scroll={false}
        className="ml-1 text-body-sm font-semibold text-primary underline underline-offset-[3px] focus-visible:focus-ring"
      >
        Alle zurücksetzen
      </Link>
    </div>
  );
}
