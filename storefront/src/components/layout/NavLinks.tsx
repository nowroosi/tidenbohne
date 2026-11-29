"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CategoryNode } from "@/lib/catalog/types";
import { cx } from "@/lib/cx";

/** Main navigation; the active section is a primary-soft pill with aria-current. */
export function NavLinks({ categories }: { categories: CategoryNode[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Hauptnavigation" className="ml-10 hidden gap-1 lg:flex">
      {categories.map((category) => {
        const active = pathname === category.path || pathname.startsWith(`${category.path}/`);
        return (
          <Link
            key={category.id}
            href={category.path}
            aria-current={active ? "page" : undefined}
            className={cx(
              "inline-flex h-(--touch-min) items-center rounded-full px-3 text-label focus-visible:focus-ring",
              active ? "bg-primary-soft text-primary" : "text-ink hover:bg-surface",
            )}
          >
            {category.name}
          </Link>
        );
      })}
    </nav>
  );
}
