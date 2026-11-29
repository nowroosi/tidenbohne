import { Suspense } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { TopBar } from "@/components/layout/TopBar";
import { IconButton } from "@/components/ui/IconButton";

export default function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#inhalt"
        className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-label text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Zum Inhalt springen
      </a>
      <TopBar />
      <Suspense>
        {/* Cart button is replaced by the cart drawer in step 7. */}
        <Header cart={<IconButton icon="bag" label="Warenkorb" disabled />} />
      </Suspense>
      <main id="inhalt" className="flex-1">
        {children}
      </main>
      <Suspense>
        <Footer />
      </Suspense>
    </>
  );
}
