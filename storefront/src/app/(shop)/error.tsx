"use client";

import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";

/** Shown when a page fails to load (e.g. Shopware not reachable). */
export default function ShopError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Container className="py-12 md:py-20">
      <p className="mb-2 text-eyebrow text-coffee uppercase">Fehler</p>
      <h1 className="mb-4 font-serif text-h1">Das hat leider nicht geklappt.</h1>
      <p className="mb-8 max-w-[65ch] text-body-lg text-ink-muted">
        Die Seite konnte gerade nicht geladen werden. Versuch es bitte in einem Moment noch einmal.
      </p>
      <Button iconLeft="refresh" onClick={reset}>
        Erneut versuchen
      </Button>
    </Container>
  );
}
