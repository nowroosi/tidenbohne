import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { FilterGroup } from "@/lib/catalog/types";
import { listingHref } from "@/lib/catalog/url";
import { cx } from "@/lib/cx";

export function Pagination(props: {
  basePath: string;
  filters: FilterGroup[];
  sort: string;
  defaultSort: string;
  page: number;
  pageCount: number;
}) {
  const { page, pageCount } = props;
  if (pageCount <= 1) return null;
  const href = (p: number) => listingHref(props.basePath, props.filters, { ...props, page: p });
  const item =
    "inline-flex size-(--touch-min) items-center justify-center rounded-full text-label focus-visible:focus-ring";
  return (
    <nav aria-label="Seiten" className="mt-12 flex justify-center gap-1">
      {page > 1 && (
        <Link
          href={href(page - 1)}
          className={cx(item, "hover:bg-surface")}
          aria-label="Vorherige Seite"
        >
          <Icon name="chevron-left" />
        </Link>
      )}
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
        <Link
          key={p}
          href={href(p)}
          aria-current={p === page ? "page" : undefined}
          className={cx(item, p === page ? "bg-primary text-on-primary" : "hover:bg-surface")}
        >
          {p}
        </Link>
      ))}
      {page < pageCount && (
        <Link
          href={href(page + 1)}
          className={cx(item, "hover:bg-surface")}
          aria-label="Nächste Seite"
        >
          <Icon name="chevron-right" />
        </Link>
      )}
    </nav>
  );
}
