import Link from "next/link";
import { AdvisorHint } from "@/components/advisor/AdvisorHint";
import { ProductCard, ProductGrid } from "@/components/product/ProductCard";
import { DEFAULT_SORT, parseFilterSelection } from "@/lib/catalog/listing";
import { getListing } from "@/lib/catalog/queries";
import { listingHref } from "@/lib/catalog/url";
import { ActiveFilters } from "./ActiveFilters";
import { selectionKey } from "@/lib/catalog/url";
import { FilterForm } from "./FilterForm";
import { MobileFilters } from "./MobileFilters";
import { Pagination } from "./Pagination";
import { SortSelect } from "./SortSelect";

type SearchParams = Record<string, string | string[] | undefined>;

/** Filter sidebar, toolbar and product grid of a category (dynamic: depends on the URL). */
export async function CategoryListing({
  categoryId,
  basePath,
  searchParams,
}: {
  categoryId: string;
  basePath: string;
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const listing = await getListing({
    categoryId,
    selection: parseFilterSelection(params),
    sort: first(params.sortierung),
    page: Number(first(params.seite) ?? 1) || 1,
  });
  const shared = { filters: listing.filters, sort: listing.sort, defaultSort: DEFAULT_SORT };

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:gap-10">
      <aside aria-label="Filter" className="hidden lg:flex lg:flex-col lg:gap-8">
        <FilterForm key={selectionKey(listing.filters)} {...shared} />
        <AdvisorHint text="Unsicher, welcher passt? Beschreib, wie du deinen Kaffee trinkst." />
      </aside>
      <div className="min-w-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-body text-ink-muted" role="status">
            {listing.total === 1 ? "1 Produkt" : `${listing.total} Produkte`}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <MobileFilters {...shared} />
            <SortSelect
              options={listing.sortings}
              value={listing.sort}
              defaultSort={DEFAULT_SORT}
            />
          </div>
        </div>
        <div className="mb-6">
          <ActiveFilters basePath={basePath} {...shared} />
        </div>
        {listing.products.length === 0 ? (
          <div className="rounded-xl bg-coffee-soft px-6 py-12 text-center">
            <h2 className="mb-2 font-serif text-h3">Nichts Passendes gefunden</h2>
            <p className="mb-6 text-body text-ink-muted">
              Mit diesen Filtern haben wir gerade keinen Kaffee im Sortiment.
            </p>
            <Link
              href={listingHref(basePath, listing.filters, { clear: true })}
              className="text-label text-primary underline underline-offset-[3px] focus-visible:focus-ring"
            >
              Alle Filter zurücksetzen
            </Link>
          </div>
        ) : (
          <ProductGrid>
            {listing.products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} headingLevel="h2" />
              </li>
            ))}
          </ProductGrid>
        )}
        <Pagination
          basePath={basePath}
          page={listing.page}
          pageCount={listing.pageCount}
          {...shared}
        />
      </div>
    </div>
  );
}
