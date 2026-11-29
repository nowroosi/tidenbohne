"use client";

import { useState } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { SearchField } from "./SearchField";

/** Search toggle for small screens: opens the search field as a row below the header. */
export function MobileSearch() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton
        icon={open ? "close" : "search"}
        label={open ? "Suche schließen" : "Suche öffnen"}
        aria-expanded={open}
        aria-controls="mobile-search"
        className="md:hidden"
        onClick={() => setOpen((value) => !value)}
      />
      <div
        id="mobile-search"
        hidden={!open}
        className="absolute inset-x-0 top-full z-20 border-b border-border bg-background px-4 py-3 md:hidden"
      >
        {open && <SearchField autoFocus />}
      </div>
    </>
  );
}
