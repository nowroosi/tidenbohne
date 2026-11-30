import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { getCategoryTree } from "@/lib/catalog/queries";
import { NewsletterForm } from "./NewsletterForm";

const linkClass =
  "inline-flex min-h-9 items-center text-label font-normal text-on-primary opacity-90 hover:underline hover:underline-offset-[3px] hover:opacity-100 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-primary";

const LEGAL = [
  { href: "/impressum", label: "Impressum" },
  { href: "/datenschutz", label: "Datenschutz" },
  { href: "/agb", label: "AGB" },
  { href: "/widerruf", label: "Widerruf" },
];

/** Footer in primary with logo, links, newsletter, legal row and waves (design system: Footer). */
export async function Footer() {
  const categories = await getCategoryTree();
  const shopLinks = categories.flatMap((category) => [category, ...category.children]);
  return (
    <footer className="relative mt-20 overflow-hidden bg-primary text-on-primary">
      <div className="relative mx-auto grid max-w-(--container-max) grid-cols-2 gap-10 px-4 pt-16 pb-20 md:px-8 lg:grid-cols-[1.6fr_1fr_1fr_1.6fr] lg:pt-20 lg:pb-24">
        <div className="col-span-2 grid max-w-[340px] content-start gap-4 lg:col-span-1">
          <Logo tone="inverse" height={44} />
          <p className="text-label leading-6 font-normal opacity-90">
            Kleine Rösterei in Hamburg-Altona. Wir rösten jeden Dienstag und verschicken innerhalb
            von 48 Stunden.
          </p>
        </div>
        <nav aria-label="Shop">
          <h2 className="mb-4 font-sans text-label font-bold">Shop</h2>
          <ul className="grid">
            {shopLinks.map((category) => (
              <li key={category.id}>
                <Link href={category.path} className={linkClass}>
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Service">
          <h2 className="mb-4 font-sans text-label font-bold">Service</h2>
          <ul className="grid">
            <li>
              <Link href="/versand" className={linkClass}>
                Versand & Zahlung
              </Link>
            </li>
            <li>
              <Link href="/kontakt" className={linkClass}>
                Kontakt
              </Link>
            </li>
          </ul>
        </nav>
        <div className="col-span-2 lg:col-span-1">
          <h2 className="mb-4 font-sans text-label font-bold">Röstfrisch-Post</h2>
          <p className="mb-3 text-body-sm opacity-90">
            Einmal im Monat: neue Kaffees, Rezepte und Röstnotizen.
          </p>
          <NewsletterForm />
        </div>
        <div className="col-span-2 flex flex-wrap justify-between gap-3 border-t border-current pt-6 text-[13px] leading-[18px] lg:col-span-4">
          <span className="opacity-85">
            © 2026 Tidenbohne · Fiktiver Demo-Shop, ein Portfolio-Projekt · Alle Preise inkl. MwSt.,
            zzgl. Versand
          </span>
          <nav aria-label="Rechtliches" className="flex flex-wrap gap-4 opacity-85">
            {LEGAL.map((link) => (
              <Link key={link.href} href={link.href} className={`${linkClass} min-h-6 text-[13px]`}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-14 text-on-primary opacity-[0.12]"
      >
        <svg viewBox="0 0 1200 56" preserveAspectRatio="none" className="block size-full">
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            d="M0 20q50-16 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0M0 38q50-16 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0"
          />
        </svg>
      </div>
    </footer>
  );
}
