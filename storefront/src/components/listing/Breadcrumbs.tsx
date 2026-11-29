import Link from "next/link";
import { Fragment } from "react";

export interface Crumb {
  name: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Brotkrumen" className="py-5 text-body-sm text-ink-muted">
      <ol className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <Fragment key={item.name}>
            {index > 0 && <li aria-hidden="true">/</li>}
            <li>
              {item.href ? (
                <Link
                  href={item.href}
                  className="hover:text-ink hover:underline focus-visible:focus-ring"
                >
                  {item.name}
                </Link>
              ) : (
                <span aria-current="page" className="text-ink">
                  {item.name}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
