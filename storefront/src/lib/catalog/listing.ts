import type { Schemas } from "@shopware/api-client/store-api-types";
import { slugify } from "@tidenbohne/catalog";
import { FILTER_GROUP_KEYS, PROPERTY_GROUPS, propertyKeyByGroupName } from "@tidenbohne/catalog";
import type { FilterGroup, SortOption } from "@tidenbohne/catalog";

type PropertyGroupEntity = Schemas["PropertyGroup"];

/** Sort options offered in the storefront (keys = Shopware sorting keys). */
export const SORTINGS: readonly SortOption[] = [
  { key: "name-asc", label: "Name A–Z" },
  { key: "price-asc", label: "Preis aufsteigend" },
  { key: "price-desc", label: "Preis absteigend" },
];
export const DEFAULT_SORT = "name-asc";
export const PAGE_SIZE = 24;

export function resolveSort(value: string | undefined): string {
  return SORTINGS.some((s) => s.key === value) ? (value as string) : DEFAULT_SORT;
}

/** URL search params → selected option slugs per filter param, e.g. { roestgrad: ["hell"] }. */
export type FilterSelection = Record<string, string[]>;

export function parseFilterSelection(
  params: Record<string, string | string[] | undefined>,
): FilterSelection {
  const selection: FilterSelection = {};
  for (const group of PROPERTY_GROUPS) {
    const raw = params[group.param];
    const values = (Array.isArray(raw) ? raw : raw ? [raw] : [])
      .flatMap((value) => value.split(","))
      .map((value) => value.trim())
      .filter(Boolean);
    if (values.length > 0) selection[group.param] = [...new Set(values)];
  }
  return selection;
}

/** Shopware property aggregation entities (unknown shape in the generated types). */
export function aggregationGroups(aggregations: unknown): PropertyGroupEntity[] {
  const properties = (aggregations as { properties?: { entities?: PropertyGroupEntity[] } } | null)
    ?.properties;
  return properties?.entities ?? [];
}

/** Option IDs for the selected slugs, as Shopware's "properties" parameter expects. */
export function selectedOptionIds(
  definitions: PropertyGroupEntity[],
  selection: FilterSelection,
): string[] {
  const ids: string[] = [];
  for (const group of definitions) {
    const key = propertyKeyByGroupName.get(group.translated?.name ?? group.name);
    const param = PROPERTY_GROUPS.find((g) => g.key === key)?.param;
    const wanted = param ? selection[param] : undefined;
    if (!wanted) continue;
    for (const option of group.options ?? []) {
      if (wanted.includes(slugify(option.translated?.name ?? option.name))) ids.push(option.id);
    }
  }
  return ids;
}

/**
 * Builds the filter groups for the UI.
 * - `definitions`: all options of the category (unfiltered aggregation).
 * - `reduced`: options still matching all active filters (Shopware reduce-aggregations).
 * In a group with an active selection every option stays available: adding an
 * option to that group is an OR and can never lead to zero results.
 */
export function buildFilterGroups(
  definitions: PropertyGroupEntity[],
  reduced: PropertyGroupEntity[] | null,
  selection: FilterSelection,
): FilterGroup[] {
  const reducedIds = reduced
    ? new Set(reduced.flatMap((group) => (group.options ?? []).map((option) => option.id)))
    : null;

  return FILTER_GROUP_KEYS.flatMap((key) => {
    const meta = PROPERTY_GROUPS.find((g) => g.key === key)!;
    const group = definitions.find(
      (g) => propertyKeyByGroupName.get(g.translated?.name ?? g.name) === key,
    );
    if (!group?.options?.length) return [];
    const selected = selection[meta.param] ?? [];
    const groupActive = selected.length > 0;
    const options = [...group.options]
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((option) => {
        const name = option.translated?.name ?? option.name;
        const value = slugify(name);
        return {
          id: option.id,
          name,
          value,
          selected: selected.includes(value),
          available: groupActive || !reducedIds || reducedIds.has(option.id),
        };
      });
    return [{ key, name: meta.name, param: meta.param, options }];
  });
}
