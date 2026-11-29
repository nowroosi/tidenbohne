"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Logo } from "@/components/brand/Logo";
import { IconButton } from "@/components/ui/IconButton";
import type { CategoryNode } from "@/lib/catalog/types";

/** Navigation drawer for small screens, built on the native <dialog> (focus trap, Escape). */
export function MobileMenu({ categories }: { categories: CategoryNode[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  // Close after navigating.
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  return (
    <>
      <IconButton
        icon="menu"
        label="Menü öffnen"
        className="lg:hidden"
        onClick={() => dialog.current?.showModal()}
      />
      <dialog
        ref={dialog}
        aria-label="Menü"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
        className="m-0 h-dvh max-h-none w-[min(100vw-3rem,var(--panel-width))] max-w-none bg-background p-0 text-ink backdrop:bg-overlay open:animate-none"
      >
        <div className="flex h-16 items-center justify-between border-b border-border pr-2 pl-4">
          <Logo variant="word" height={32} />
          <IconButton icon="close" label="Menü schließen" onClick={() => dialog.current?.close()} />
        </div>
        <nav aria-label="Hauptnavigation mobil" className="p-4">
          <ul className="flex flex-col gap-1">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={category.path}
                  className="flex min-h-(--touch-min) items-center rounded-md px-3 font-serif text-h4 hover:bg-surface focus-visible:focus-ring"
                >
                  {category.name}
                </Link>
                {category.children.length > 0 && (
                  <ul className="mb-2 ml-3 flex flex-col">
                    {category.children.map((child) => (
                      <li key={child.id}>
                        <Link
                          href={child.path}
                          className="flex min-h-(--touch-min) items-center rounded-md px-3 text-body text-ink-muted hover:bg-surface hover:text-ink focus-visible:focus-ring"
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </dialog>
    </>
  );
}
