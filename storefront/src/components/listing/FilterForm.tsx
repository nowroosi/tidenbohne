"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { FilterGroup } from "@/lib/catalog/types";
import { cx } from "@/lib/cx";

interface FilterFormProps {
  filters: FilterGroup[];
  sort: string;
  defaultSort: string;
  /** Called after a change was applied (closes the mobile panel). */
  onApplied?: () => void;
  /** Mobile panel: apply with an explicit button instead of on every change. */
  explicitApply?: boolean;
}

/**
 * Filter chips as a GET form (design system: FilterChip, FilterGroup):
 * multi-select checkboxes per group in fieldset/legend. With JavaScript every
 * change updates the URL at once; without, "Filter anwenden" submits the form.
 * A chip without matches is disabled, not hidden.
 */
export function FilterForm({
  filters,
  sort,
  defaultSort,
  onApplied,
  explicitApply,
}: FilterFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function navigate(form: HTMLFormElement) {
    const params = new URLSearchParams();
    const data = new FormData(form);
    for (const group of filters) {
      const values = data.getAll(group.param).map(String);
      if (values.length > 0) params.set(group.param, values.join(","));
    }
    if (sort !== defaultSort) params.set("sortierung", sort);
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
    onApplied?.();
  }

  return (
    <form
      method="get"
      action={pathname}
      aria-busy={pending || undefined}
      onChange={(event) => {
        if (!explicitApply) navigate(event.currentTarget);
      }}
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        navigate(event.currentTarget);
      }}
      className="flex flex-col gap-8"
    >
      {sort !== defaultSort && <input type="hidden" name="sortierung" value={sort} />}
      {filters.map((group) => (
        <fieldset key={group.key} className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-3 p-0 text-label font-bold">{group.name}</legend>
          <div className="flex flex-wrap gap-2">
            {group.options.map((option) => (
              <label
                key={option.id}
                className={cx(
                  "inline-flex h-(--control-md) cursor-pointer items-center gap-2 rounded-full border-[1.5px] px-5 text-label whitespace-nowrap",
                  "border-border-strong bg-surface-raised text-ink hover:border-primary hover:text-primary",
                  "has-checked:border-primary has-checked:bg-primary has-checked:text-on-primary has-checked:hover:border-primary-hover has-checked:hover:bg-primary-hover",
                  "has-disabled:cursor-not-allowed has-disabled:border-border has-disabled:bg-surface has-disabled:text-ink-muted",
                  "has-focus-visible:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--focus)]",
                )}
              >
                <input
                  type="checkbox"
                  name={group.param}
                  value={option.value}
                  defaultChecked={option.selected}
                  disabled={!option.available && !option.selected}
                  className="peer sr-only"
                />
                {/* Wrapper controls visibility: the icon itself sets display. */}
                <span className="hidden peer-checked:inline-flex">
                  <Icon name="check" size={18} />
                </span>
                {option.name}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {explicitApply ? (
        <Button type="submit" fullWidth loading={pending}>
          Filter anwenden
        </Button>
      ) : (
        <noscript>
          <Button type="submit" variant="secondary">
            Filter anwenden
          </Button>
        </noscript>
      )}
    </form>
  );
}
