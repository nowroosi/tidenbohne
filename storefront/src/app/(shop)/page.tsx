import type { Metadata } from "next";
import Link from "next/link";
import { AdvisorHero } from "@/components/advisor/AdvisorHero";
import { AdvisorTip } from "@/components/advisor/AdvisorTip";
import { Container } from "@/components/layout/Container";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { ProductCard, ProductGrid } from "@/components/product/ProductCard";
import { ReviewSection } from "@/components/reviews/ReviewSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { BenefitList } from "@/components/ui/BenefitList";
import { Icon } from "@/components/ui/Icon";
import { Marquee } from "@/components/ui/Marquee";
import { PhotoSlot, type PhotoArt } from "@/components/ui/PhotoSlot";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { findCategoryByPath } from "@tidenbohne/catalog";
import { getCategoryTree, getFeaturedReviews, getProductsByBadge } from "@/lib/catalog/queries";
import { websiteJsonLd } from "@/lib/seo/structured-data";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/**
 * Home page after the design system's ScreenHome, with the advisor in the
 * hero. Reviews are labeled examples while the demo shop has no customers.
 */

const CATEGORIES: Array<{ path: string[]; art: PhotoArt; tone: "coffee" | "harbor" | "kraft" }> = [
  { path: ["kaffee", "espresso"], art: "roast", tone: "coffee" },
  { path: ["kaffee", "filterkaffee"], art: "cup", tone: "harbor" },
  { path: ["kaffee", "entkoffeiniert"], art: "beans", tone: "kraft" },
  { path: ["zubehoer"], art: "harbor", tone: "coffee" },
];

const STEPS: Array<
  [title: string, text: string, art: PhotoArt, tone: "coffee" | "harbor" | "kraft"]
> = [
  [
    "Direkt von der Farm",
    "Wir kaufen bei Farmen, die wir kennen – fair und transparent.",
    "farm",
    "kraft",
  ],
  ["Langsam geröstet", "In kleinen Chargen, jeden Dienstag in Altona.", "roast", "coffee"],
  ["Frisch verpackt", "Mit Aromaventil, direkt nach der Röstung.", "beans", "harbor"],
  ["In deiner Tasse", "In 1–3 Werktagen bei dir – samt Brühtipps.", "cup", "coffee"],
];

export default async function HomePage() {
  const [bestsellers, tree, featured] = await Promise.all([
    getProductsByBadge("Bestseller", 4),
    getCategoryTree(),
    getFeaturedReviews(),
  ]);
  // Tip next to the hero photo: a chocolatey bestseller, the first one otherwise.
  const tip =
    bestsellers.find((product) => product.flavor.includes("Schokolade")) ?? bestsellers[0];
  const categories = CATEGORIES.flatMap((entry) => {
    const category = findCategoryByPath(tree, entry.path);
    return category ? [{ ...entry, category }] : [];
  });

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <Container>
        <div className="grid items-center gap-10 pt-10 pb-6 lg:grid-cols-[6fr_5fr] lg:gap-16 lg:pt-16 lg:pb-12">
          <AdvisorHero />
          <div className="relative">
            <PhotoSlot label="Kaffee am Hafen" art="harbor" tone="harbor" ratio="portrait" />
            {tip && (
              <div className="relative -mt-12 ml-4 lg:absolute lg:-bottom-8 lg:-left-8 lg:mt-0 lg:ml-0">
                <AdvisorTip product={tip} text="Passt, wenn du es schokoladig magst." />
              </div>
            )}
          </div>
        </div>

        <div className="pt-6 pb-2">
          <BenefitList
            columns={4}
            items={[
              ["flame", "Röstfrisch", "Geröstet jeden Dienstag in Altona"],
              ["leaf", "Fair & direkt", "Von Farmen, die wir kennen"],
              ["truck", "Schnell bei dir", "In 1–3 Werktagen, ab 39 € gratis"],
              ["shield-check", "Ehrlich ausgezeichnet", "Grundpreis und Herkunft bei jedem Kaffee"],
            ]}
          />
        </div>

        {bestsellers.length > 0 && (
          <section className="pt-12 md:pt-20">
            <Reveal>
              <SectionHeading
                eyebrow="Beliebt bei unseren Gästen"
                title="Unsere Bestseller"
                action={
                  <Link
                    href="/kaffee"
                    className="inline-flex min-h-(--touch-min) items-center gap-1 text-label font-bold text-primary underline underline-offset-4 focus-visible:focus-ring"
                  >
                    Alle Kaffees <Icon name="arrow-right" size={18} />
                  </Link>
                }
              />
            </Reveal>
            <ProductGrid wide>
              {bestsellers.map((product, index) => (
                <Reveal as="li" key={product.id} delay={index * 80} className="flex flex-col">
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </ProductGrid>
          </section>
        )}
      </Container>

      <div className="pt-12 md:pt-20">
        <Marquee
          items={[
            "Frisch geröstet",
            "Fair gehandelt",
            "Aus Hamburg",
            "Jeden Dienstag",
            "Direkt von der Farm",
          ]}
        />
      </div>

      <Container>
        <section className="pt-12 md:pt-20">
          <SectionHeading eyebrow="Für jede Zubereitung" title="Finde deinen Kaffee" />
          <ul className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
            {categories.map(({ category, art, tone }, index) => (
              <Reveal as="li" key={category.id} delay={index * 80}>
                <Link
                  href={category.path}
                  className="group/cat grid gap-3 rounded-xl text-ink focus-visible:focus-ring"
                >
                  <span className="block rounded-xl transition-shadow duration-(--duration-base) group-hover/cat:shadow-sm">
                    <PhotoSlot
                      label={category.name}
                      art={art}
                      tone={tone}
                      ratio="square"
                      hideLabel
                    />
                  </span>
                  <span className="flex items-center justify-between font-serif text-[20px] leading-[26px] font-semibold">
                    {category.name}
                    <Icon name="arrow-right" size={20} />
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>

        <section className="pt-12 md:pt-20" aria-labelledby="story-title">
          <Reveal className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <PhotoSlot label="Unser Röster" art="roast" tone="coffee" />
            <div className="grid gap-5">
              <p className="text-eyebrow text-coffee uppercase">Unsere Geschichte</p>
              <h2 id="story-title" className="font-serif text-h2">
                Geröstet zwischen Ebbe und Flut
              </h2>
              <p className="text-body-lg text-ink-muted">
                Was als Hobby in einer Altonaer Garage begann, ist heute eine kleine Rösterei mit
                großer Liebe zum Detail. Wir rösten langsam, in kleinen Chargen – und nur, was wir
                selbst gern trinken.
              </p>
              <dl className="grid grid-cols-3 gap-4">
                {[
                  ["12 kg", "pro Röstcharge"],
                  ["48 h", "von der Röstung bis zum Versand"],
                  ["9", "Herkünfte im Sortiment"],
                ].map(([value, label]) => (
                  <div key={label}>
                    <dt className="font-serif text-[34px] leading-10 font-semibold text-primary">
                      {value}
                    </dt>
                    <dd className="text-body-sm text-ink-muted">{label}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        </section>

        <section className="pt-12 md:pt-20">
          <SectionHeading eyebrow="So arbeiten wir" title="Von der Bohne in die Tasse" center />
          <ol className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text, art, tone], index) => (
              <Reveal as="li" key={title} delay={index * 80} className="grid content-start gap-3">
                <PhotoSlot label={title} art={art} tone={tone} hideLabel />
                <span
                  aria-hidden="true"
                  className="inline-flex size-9 items-center justify-center rounded-full bg-primary text-label font-bold text-on-primary"
                >
                  {index + 1}
                </span>
                <h3 className="mt-1 font-serif text-h4">{title}</h3>
                <p className="text-label leading-[22px] font-normal text-ink-muted">{text}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        {featured.reviews.length > 0 && (
          <div className="pt-12 md:pt-20">
            <ReviewSection
              id="bewertungen"
              eyebrow="Das sagen unsere Gäste"
              summary={featured.summary}
              reviews={featured.reviews}
            />
          </div>
        )}

        <section className="pt-12 md:pt-20" aria-labelledby="newsletter-title">
          <div className="grid items-center gap-10 rounded-xl bg-coffee-soft px-6 py-10 lg:grid-cols-2 lg:gap-16 lg:p-16">
            <div className="grid gap-4">
              <p className="text-eyebrow text-coffee uppercase">Röstfrisch-Post</p>
              <h2 id="newsletter-title" className="font-serif text-h2">
                Neues aus der Rösterei
              </h2>
              <p className="text-body-lg text-ink-muted">
                Einmal im Monat: neue Kaffees, Brühtipps und Geschichten aus der Rösterei.
              </p>
            </div>
            <NewsletterForm variant="band" />
          </div>
        </section>
      </Container>
    </>
  );
}
