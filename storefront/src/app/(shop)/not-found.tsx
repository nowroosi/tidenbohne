import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { PhotoSlot } from "@/components/ui/PhotoSlot";

export default function NotFound() {
  return (
    <Container className="grid items-center gap-10 py-12 md:grid-cols-2 md:py-20">
      <div>
        <p className="mb-2 text-eyebrow text-coffee uppercase">Seite nicht gefunden</p>
        <h1 className="mb-4 font-serif text-h1">Hier ist gerade Ebbe.</h1>
        <p className="mb-8 max-w-[65ch] text-body-lg text-ink-muted">
          Die Seite gibt es nicht (mehr). Vielleicht findest du deinen Kaffee in unserem Sortiment.
        </p>
        <ButtonLink href="/kaffee" iconRight="arrow-right">
          Alle Kaffees ansehen
        </ButtonLink>
      </div>
      <PhotoSlot label="Hafen bei Ebbe" art="harbor" tone="harbor" />
    </Container>
  );
}
