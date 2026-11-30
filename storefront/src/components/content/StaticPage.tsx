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

/** Demo notice on legal pages; `draft` marks texts that need a legal review before a real launch. */
export function DemoNotice({ draft = false }: { draft?: boolean }) {
  return (
    <p className="rounded-lg bg-warning-soft p-4 text-body text-ink">
      <strong className="text-warning">Demo-Shop:</strong> Tidenbohne ist eine fiktive Rösterei.
      Dieser Shop ist ein Portfolio-Projekt, es werden keine Waren verkauft und keine Verträge
      geschlossen.
      {draft &&
        " Dieser Text ist ein Entwurf und müsste vor einem echten Launch rechtlich geprüft werden."}
    </p>
  );
}
