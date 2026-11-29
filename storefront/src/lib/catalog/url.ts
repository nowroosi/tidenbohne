import type { FilterGroup } from "@tidenbohne/catalog";

/** Builds a listing URL from filter groups, with one option toggled/removed or all filters cleared. */
export function listingHref(
  basePath: string,
  filters: FilterGroup[],
  options: {
    sort?: string;
    defaultSort?: string;
    toggle?: { param: string; value: string };
    clear?: boolean;
    page?: number;
  } = {},
): string {
  const params = new URLSearchParams();
  if (!options.clear) {
    for (const group of filters) {
      let values = group.options.filter((o) => o.selected).map((o) => o.value);
      if (options.toggle?.param === group.param) {
        const { value } = options.toggle;
        values = values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
      }
      if (values.length > 0) params.set(group.param, values.join(","));
    }
  }
  if (options.sort && options.sort !== options.defaultSort) params.set("sortierung", options.sort);
  if (options.page && options.page > 1) params.set("seite", String(options.page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

/** Stable key of the current selection: remounts the (uncontrolled) filter form when the URL changes. */
export function selectionKey(filters: FilterGroup[]): string {
  return filters
    .map((g) =>
      g.options
        .filter((o) => o.selected)
        .map((o) => o.value)
        .join("+"),
    )
    .join("|");
}
