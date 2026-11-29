"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import type { FilterGroup } from "@/lib/catalog/types";
import { selectionKey } from "@/lib/catalog/url";
import { FilterForm } from "./FilterForm";

/** Filter panel for small screens (dialog from the right). */
export function MobileFilters(props: {
  filters: FilterGroup[];
  sort: string;
  defaultSort: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const active = props.filters.reduce(
    (sum, g) => sum + g.options.filter((o) => o.selected).length,
    0,
  );
  return (
    <>
      <Button
        variant="secondary"
        iconLeft="sliders"
        onClick={() => dialog.current?.showModal()}
        className="lg:hidden"
      >
        Filter{active > 0 ? ` (${active})` : ""}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="filter-title"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
        className="m-0 ml-auto h-dvh max-h-none w-full max-w-(--panel-width) rounded-l-xl bg-surface-raised p-0 text-ink shadow-md backdrop:bg-overlay open:flex open:animate-[tb-slide-in_var(--duration-base)_var(--ease-out)] open:flex-col"
      >
        <div className="flex items-center justify-between border-b border-border py-4 pr-3 pl-6">
          <h2 id="filter-title" className="font-serif text-h3">
            Filter
          </h2>
          <IconButton
            icon="close"
            label="Filter schließen"
            onClick={() => dialog.current?.close()}
          />
        </div>
        <div className="flex-1 overflow-auto px-6 py-6">
          <FilterForm
            key={selectionKey(props.filters)}
            {...props}
            explicitApply
            onApplied={() => dialog.current?.close()}
          />
        </div>
      </dialog>
    </>
  );
}
