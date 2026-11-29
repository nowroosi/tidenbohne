"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useId } from "react";
import { Icon } from "@/components/ui/Icon";
import type { SortOption } from "@/lib/catalog/types";

/** Native select as a pill (design system: SortSelect); the choice goes into the URL. */
export function SortSelect({
  options,
  value,
  defaultSort,
}: {
  options: SortOption[];
  value: string;
  defaultSort: string;
}) {
  const id = useId();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <div className="relative inline-flex items-center gap-3">
      <label htmlFor={id} className="text-body whitespace-nowrap text-ink-muted">
        Sortieren
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => {
          const params = new URLSearchParams(searchParams.toString());
          params.delete("seite");
          if (event.target.value === defaultSort) params.delete("sortierung");
          else params.set("sortierung", event.target.value);
          const query = params.toString();
          router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
        }}
        className="h-(--control-md) cursor-pointer appearance-none rounded-full border-[1.5px] border-border-strong bg-surface-raised pr-11 pl-5 text-label text-ink hover:border-ink focus-visible:focus-ring"
      >
        {options.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </select>
      <Icon name="chevron-down" size={18} className="pointer-events-none absolute right-4" />
    </div>
  );
}
