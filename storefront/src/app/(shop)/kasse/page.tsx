import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { OrderSummary } from "@/components/checkout/OrderSummary";
import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { getCart } from "@/lib/cart/cart";
import { getCheckoutOptions } from "@/lib/checkout/options";

export const metadata: Metadata = { title: "Kasse", robots: { index: false } };

/** Guest checkout: the cart is read from the session cookie inside Suspense. */
export default function CheckoutPage() {
  return (
    <Container className="py-12 md:py-16">
      <p className="mb-2 text-eyebrow text-coffee uppercase">Checkout</p>
      <h1 className="mb-10 font-serif text-h1">Kasse</h1>
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutContent />
      </Suspense>
    </Container>
  );
}

async function CheckoutContent() {
  const [cart, options] = await Promise.all([getCart(), getCheckoutOptions()]);

  if (cart.items.length === 0) {
    return (
      <div className="grid max-w-[65ch] justify-items-start gap-6">
        <p className="text-body-lg">Dein Warenkorb ist leer.</p>
        <ButtonLink href="/kaffee" iconRight="arrow-right">
          Kaffee entdecken
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[7fr_5fr] lg:gap-16">
      <CheckoutForm
        countryName={options.countryName}
        shipping={{ name: options.shipping.name, deliveryTime: options.shipping.deliveryTime }}
        payment={{ name: options.payment.name }}
        initialTotal={cart.total}
        initialShipping={cart.shipping}
      />
      <OrderSummary initialCart={cart} />
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[7fr_5fr] lg:gap-16">
      <div className="grid gap-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-(--control-md) w-full" />
        <Skeleton className="h-(--control-md) w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
