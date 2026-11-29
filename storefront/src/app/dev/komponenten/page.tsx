import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { ProductImage } from "@/components/product/ProductImage";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { ICONS, type IconName } from "@/components/ui/icons";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Skeleton } from "@/components/ui/Skeleton";
import { Toast } from "@/components/ui/Toast";

export const metadata: Metadata = { title: "Komponenten (intern)", robots: { index: false } };

/** Internal component overview for visual checks during development. Not available in production. */
export default function ComponentsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto flex w-full max-w-(--container-max) flex-col gap-12 px-4 py-12 md:px-8">
      <SectionHeading
        eyebrow="Intern"
        title="Komponenten"
        intro="Basis-Komponenten nach docs/design-system.md."
        as="h1"
      />

      <section className="flex flex-wrap items-center gap-8">
        <Logo />
        <Logo variant="word" height={32} />
        <Logo variant="icon" height={48} />
        <div className="rounded-lg bg-primary p-4">
          <Logo tone="inverse" height={44} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button iconLeft="bag">In den Warenkorb</Button>
          <Button variant="secondary">Mehr über uns</Button>
          <Button variant="ghost">Abbrechen</Button>
          <Button iconRight="arrow-right">Beraten lassen</Button>
          <Button loading>In den Warenkorb</Button>
          <Button disabled>Ausverkauft</Button>
          <ButtonLink href="/" variant="secondary" iconRight="arrow-right">
            Alle Kaffees
          </ButtonLink>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Klein</Button>
          <Button size="lg">Groß</Button>
          <div className="rounded-lg bg-primary p-3">
            <Button variant="light">Newsletter abonnieren</Button>
          </div>
          <IconButton icon="bag" label="Warenkorb" count={3} />
          <IconButton icon="search" label="Suchen" />
        </div>
      </section>

      <section className="flex flex-wrap gap-2">
        <Badge tone="neu">Neu</Badge>
        <Badge tone="bestseller">Bestseller</Badge>
        <Badge>Ausverkauft</Badge>
        <Badge tone="success">Auf Lager</Badge>
        <Badge tone="warning">Nur noch 3</Badge>
        <Badge tone="danger">Fehler</Badge>
      </section>

      <section className="grid grid-cols-6 gap-4 text-ink sm:grid-cols-9 lg:grid-cols-12">
        {(Object.keys(ICONS) as IconName[]).map((name) => (
          <div key={name} className="flex flex-col items-center gap-1 text-caption text-ink-muted">
            <Icon name={name} size={24} className="text-ink" />
            {name}
          </div>
        ))}
      </section>

      <section className="grid grid-cols-2 gap-6 md:grid-cols-4">
        <ProductImage name="Speicherstadt Espresso" tone="harbor" />
        <ProductImage name="Kenia Nyeri AA" tone="coffee" content="500 g" />
        <ProductImage name="Handmühle Kaffeekapitän" />
        <div className="flex flex-col gap-2" aria-busy="true">
          <Skeleton variant="image" />
          <Skeleton className="w-3/5" />
          <Skeleton className="w-4/5" />
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <PhotoSlot label="Rösterei Altona" art="roast" />
        <PhotoSlot label="Hafen" art="harbor" tone="harbor" ratio="portrait" />
        <PhotoSlot label="Farmbesuch" art="farm" tone="kraft" ratio="square" />
      </section>

      <section className="flex flex-col gap-3">
        <Toast title="Im Warenkorb" action="Warenkorb ansehen">
          Speicherstadt Espresso, 250 g
        </Toast>
        <Toast tone="info" title="Neu geröstet">
          Jeden Dienstag frisch.
        </Toast>
        <Toast tone="danger" title="Das hat nicht geklappt">
          Bitte versuch es noch einmal.
        </Toast>
      </section>
    </main>
  );
}
