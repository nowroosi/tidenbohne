import type { ReactNode } from "react";
import { Container } from "@/components/layout/Container";

/** Simple text page (legal, service). Body text max. ~65 characters wide. */
export function StaticPage({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <Container className="py-12 md:py-20">
      <p className="mb-2 text-eyebrow text-coffee uppercase">{eyebrow}</p>
      <h1 className="mb-8 font-serif text-h1">{title}</h1>
      <div className="flex max-w-[65ch] flex-col gap-4 text-body-lg text-ink [&_h2]:mt-6 [&_h2]:font-serif [&_h2]:text-h3">
        {children}
      </div>
    </Container>
  );
}

/** Notice on placeholder legal texts (backlog: real texts before launch). */
export function PlaceholderNotice() {
  return (
    <p className="rounded-lg bg-warning-soft p-4 text-body text-ink">
      <strong className="text-warning">Platzhalter:</strong> Tidenbohne ist ein fiktiver Demo-Shop.
      Dieser Text wird vor einem echten Launch durch einen rechtlich geprüften Text ersetzt.
    </p>
  );
}
