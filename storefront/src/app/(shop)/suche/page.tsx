import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { SearchField } from "@/components/layout/SearchField";
import { ListingSkeleton } from "@/components/listing/ListingSkeleton";
import { ProductCard, ProductGrid } from "@/components/product/ProductCard";
import { Icon } from "@/components/ui/Icon";
import { searchProducts } from "@/lib/catalog/queries";
import { cx } from "@/lib/cx";

export const metadata: Metadata = { title: "Suche", robots: { index: false } };

/** Search terms that find something in the catalog (flavor, brewing method, synonym). */
const SUGGESTIONS = ["Schokolade", "Siebträger", "koffeinfrei", "Äthiopien", "Kaffeemühle"];

export default function SearchPage({ searchParams }: PageProps<"/suche">) {
  return (
    <Container className="py-12 md:py-16">
      <Suspense fallback={<ListingSkeleton />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/suche">, "searchParams">) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const query = (first(params.q) ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number(first(params.seite) ?? 1) || 1);
  const result = query.length >= 2 ? await searchProducts(query, page) : null;

  return (
    <>
      <p className="mb-2 text-eyebrow text-coffee uppercase">Suche</p>
      <h1 className="mb-6 font-serif text-h1">
        {query ? (
          <>
            Ergebnisse für „<span className="break-words">{query}</span>“
          </>
        ) : (
          "Wonach suchst du?"
        )}
      </h1>
      <SearchField key={query} defaultValue={query} className="mb-8 max-w-[480px]" />

      {result && result.total > 0 ? (
        <>
          <p role="status" className="mb-6 text-body text-ink-muted">
            {result.total === 1 ? "1 Produkt gefunden" : `${result.total} Produkte gefunden`}
          </p>
          <ProductGrid wide>
            {result.products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} headingLevel="h2" />
              </li>
            ))}
          </ProductGrid>
          {result.pageCount > 1 && (
            <nav aria-label="Seiten" className="mt-12 flex justify-center gap-1">
              {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={`/suche?q=${encodeURIComponent(query)}${p > 1 ? `&seite=${p}` : ""}`}
                  aria-current={p === page ? "page" : undefined}
                  className={cx(
                    "inline-flex size-(--touch-min) items-center justify-center rounded-full text-label focus-visible:focus-ring",
                    p === page ? "bg-primary text-on-primary" : "hover:bg-surface",
                  )}
                >
                  {p}
                </Link>
              ))}
            </nav>
          )}
        </>
      ) : (
        <div className="rounded-xl bg-coffee-soft px-6 py-12 text-center">
          {query && (
            <>
              <h2 className="mb-2 font-serif text-h3">Dazu haben wir nichts gefunden</h2>
              <p className="mb-6 text-body text-ink-muted">
                Versuch es mit einem Geschmack, einer Herkunft oder deiner Zubereitung.
              </p>
            </>
          )}
          <ul className="flex flex-wrap justify-center gap-2" aria-label="Suchvorschläge">
            {SUGGESTIONS.map((term) => (
              <li key={term}>
                <Link
                  href={`/suche?q=${encodeURIComponent(term)}`}
                  className="inline-flex h-10 items-center gap-2 rounded-full border-[1.5px] border-border-strong bg-surface-raised px-5 text-label font-medium hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:focus-ring"
                >
                  <Icon name="search" size={16} />
                  {term}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
