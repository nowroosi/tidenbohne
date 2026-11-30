import { Suspense } from "react";
import { AdvisorChat } from "@/components/advisor/AdvisorChat";
import { AdvisorLauncher } from "@/components/advisor/AdvisorLauncher";
import { AdvisorProvider } from "@/components/advisor/AdvisorProvider";
import { CartButton } from "@/components/cart/CartButton";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { CartLoader } from "@/components/cart/CartLoader";
import { CartProvider } from "@/components/cart/CartProvider";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { TopBar } from "@/components/layout/TopBar";

export default function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <CartProvider>
      <AdvisorProvider>
        <a
          href="#inhalt"
          className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-label text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Zum Inhalt springen
        </a>
        <TopBar />
        <Suspense>
          <Header cart={<CartButton />} />
        </Suspense>
        <main id="inhalt" className="flex-1">
          {children}
        </main>
        <Suspense>
          <Footer />
        </Suspense>
        <CartDrawer />
        {/* The cart depends on the session cookie: streamed in, the page shell stays static. */}
        <Suspense>
          <CartLoader />
        </Suspense>
        <AdvisorLauncher />
        <AdvisorChat />
      </AdvisorProvider>
    </CartProvider>
  );
}
