import type { Metadata } from "next";
import { Suspense } from "react";
import { CartSync } from "@/components/cart/CartSync";
import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatPrice } from "@tidenbohne/catalog";
import { EMPTY_CART } from "@/lib/cart/types";
import { readLastOrder } from "@/lib/checkout/last-order";

export const metadata: Metadata = { title: "Bestellung abgeschlossen", robots: { index: false } };

export default function ConfirmationPage() {
  return (
    <Container className="py-12 md:py-20">
      {/* The Shopware session ended with the order: empty the client cart too. */}
      <CartSync cart={EMPTY_CART} />
      <Suspense fallback={<Skeleton className="h-48 w-full max-w-[65ch]" />}>
        <Confirmation />
      </Suspense>
    </Container>
  );
}

async function Confirmation() {
  const order = await readLastOrder();
  if (!order) {
    return (
      <div className="grid max-w-[65ch] justify-items-start gap-6">
        <h1 className="font-serif text-h1">Keine aktuelle Bestellung</h1>
        <p className="text-body-lg">
          Hier steht nach einer Bestellung die Bestätigung. Gerade gibt es keine.
        </p>
        <ButtonLink href="/kaffee" iconRight="arrow-right">
          Kaffee entdecken
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="grid max-w-[65ch] justify-items-start gap-6">
      <p className="inline-flex items-center gap-2 rounded-full bg-success-soft px-4 py-2 text-label font-bold text-success">
        <Icon name="check-circle" size={18} />
        Bestellung eingegangen
      </p>
      <h1 className="font-serif text-h1">Danke für deine Bestellung!</h1>
      <dl className="grid w-full grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-lg bg-surface p-6 text-body">
        <dt className="font-semibold">Bestellnummer</dt>
        <dd className="tabular">{order.number}</dd>
        <dt className="font-semibold">Summe</dt>
        <dd className="tabular">{formatPrice(order.total)}</dd>
        <dt className="font-semibold">Zahlung</dt>
        <dd>{order.paymentName}</dd>
        <dt className="font-semibold">E-Mail</dt>
        <dd className="break-all">{order.email}</dd>
      </dl>
      <p className="text-body-lg">
        In einem echten Shop bekämst du jetzt eine E-Mail mit den Bankdaten für die Überweisung, und
        wir würden nach Zahlungseingang rösten und verschicken.
      </p>
      <p className="rounded-lg bg-warning-soft p-4 text-body">
        <strong className="text-warning">Demo-Shop:</strong> Die Bestellung liegt wie in einem
        echten Shop in Shopware, es wird aber nichts berechnet und nichts verschickt. Sie wird nach
        24 Stunden gelöscht.
      </p>
      <ButtonLink href="/" iconRight="arrow-right">
        Zur Startseite
      </ButtonLink>
    </div>
  );
}
