import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { getCategoryTree } from "@/lib/catalog/queries";
import { MobileMenu } from "./MobileMenu";
import { MobileSearch } from "./MobileSearch";
import { NavLinks } from "./NavLinks";
import { SearchField } from "./SearchField";

/**
 * Header (design system: Header): 64px mobile, 76px from md. Mobile: menu,
 * logo, search, cart. From md the search field, from lg the navigation.
 * Account and wishlist are not part of phase 2 (see backlog).
 */
export async function Header({ cart }: { cart: ReactNode }) {
  const categories = await getCategoryTree();
  return (
    <header className="relative border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-(--container-max) items-center gap-2 pr-2 pl-3 md:h-(--header-height) md:pr-6 md:pl-8">
        <MobileMenu categories={categories} />
        <Link
          href="/"
          aria-label="Tidenbohne – zur Startseite"
          className="inline-flex rounded-sm p-1 text-ink focus-visible:focus-ring"
        >
          <Logo height={40} className="hidden sm:block" />
          <Logo variant="word" height={32} className="sm:hidden" />
        </Link>
        <NavLinks categories={categories} />
        <SearchField
          className="ml-auto hidden max-w-[300px] flex-1 md:block"
          placeholder="Kaffee suchen …"
        />
        <div className="ml-auto flex items-center md:ml-3">
          <MobileSearch />
          {cart}
        </div>
      </div>
    </header>
  );
}
