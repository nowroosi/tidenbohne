import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdvisorHint } from "@/components/advisor/AdvisorHint";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs, type Crumb } from "@/components/listing/Breadcrumbs";
import { BuyBox } from "@/components/product/BuyBox";
import { ProductCard, ProductGrid } from "@/components/product/ProductCard";
import { ProductVisual } from "@/components/product/ProductVisual";
import { ReviewSection } from "@/components/reviews/ReviewSection";
import { TasteProfile } from "@/components/product/TasteProfile";
import { Badge } from "@/components/ui/Badge";
import { Rating } from "@/components/ui/Rating";
import { BenefitList } from "@/components/ui/BenefitList";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Skeleton } from "@/components/ui/Skeleton";
import { JsonLd } from "@/components/seo/JsonLd";
import { findCategoryById } from "@tidenbohne/catalog";
import {
  getAllProductSlugs,
  getCategoryTree,
  getPairings,
  getProductBySlug,
  getProductReviews,
} from "@/lib/catalog/queries";
import { breadcrumbJsonLd, productJsonLd, stripHtml } from "@/lib/seo/structured-data";
import { openGraph } from "@/lib/site";
import type { CategoryNode, ProductDetail } from "@tidenbohne/catalog";

export async function generateStaticParams() {
  return (await getAllProductSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/produkt/[slug]">): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return {};
  const description = stripHtml(product.descriptionHtml).slice(0, 160);
  const path = `/produkt/${product.slug}`;
  return {
    title: product.name,
    description,
    alternates: { canonical: path },
    openGraph: openGraph({ title: product.name, description, url: path }),
  };
}

/** URL data is read inside Suspense, so navigating between products is instant (see category page). */
export default function ProductPage({ params }: PageProps<"/produkt/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <Container className="grid gap-10 py-12 lg:grid-cols-[6fr_5fr] lg:gap-16">
      <Skeleton variant="image" />
      <div className="grid content-start gap-4">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="w-1/2" />
        <Skeleton className="mt-6 h-(--control-lg) w-full rounded-full" />
      </div>
    </Container>
  );
}

function crumbsFor(tree: CategoryNode[], product: ProductDetail): Crumb[] {
  const category = product.categoryIds.map((id) => findCategoryById(tree, id)).find(Boolean);
  const crumbs: Crumb[] = [{ name: "Startseite", href: "/" }];
  if (category) {
    const segments = category.path.split("/").filter(Boolean);
    let level = tree;
    for (const segment of segments) {
      const node = level.find((c) => c.slug === segment);
      if (!node) break;
      crumbs.push({ name: node.name, href: node.path });
      level = node.children;
    }
  }
  crumbs.push({ name: product.name });
  return crumbs;
}

async function ProductContent({ params }: Pick<PageProps<"/produkt/[slug]">, "params">) {
  const { slug } = await params;
  const [product, tree] = await Promise.all([getProductBySlug(slug), getCategoryTree()]);
  if (!product) notFound();
  const [pairings, reviews] = await Promise.all([
    getPairings(product),
    product.rating ? getProductReviews(product.id) : [],
  ]);

  const facts = [
    ["Herkunft", product.origin.join(", ")],
    ["Röstgrad", product.roastLevel],
    ["Säure", product.acidity],
    ["Zubereitung", product.brewing.join(", ")],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  const crumbs = crumbsFor(tree, product);

  return (
    <>
      <JsonLd data={productJsonLd(product)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Container>
        <Breadcrumbs items={crumbs} />
        <div className="grid gap-10 lg:grid-cols-[6fr_5fr] lg:gap-16">
          <div className="relative self-start lg:sticky lg:top-6">
            <ProductVisual
              name={product.name}
              kind={product.kind}
              roastLevel={product.roastLevel}
              avoidHarbor={product.badges.includes("Neu")}
              radius="lg"
              showPhotoLabel
            />
            {product.badges.length > 0 && (
              <div className="absolute top-4 left-4 flex gap-1">
                {product.badges.map((badge) => (
                  <Badge key={badge} tone={badge === "Neu" ? "neu" : "bestseller"}>
                    {badge}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="grid content-start gap-6">
            <div>
              <h1 className="font-serif text-h1">{product.name}</h1>
              {product.flavor.length > 0 && (
                <p className="mt-2 text-body-lg text-ink-muted">
                  <span className="sr-only">Geschmack: </span>
                  {product.flavor.join(" · ")}
                </p>
              )}
              {product.rating && (
                <p className="mt-3 flex flex-wrap items-center gap-3">
                  <Rating value={product.rating.average} count={product.rating.count} size={18} />
                  <a
                    href="#bewertungen"
                    className="inline-flex min-h-(--touch-min) items-center text-body-sm text-primary underline underline-offset-4 focus-visible:focus-ring"
                  >
                    Bewertungen lesen
                  </a>
                </p>
              )}
            </div>

            <BuyBox product={product} />

            <BenefitList
              columns={2}
              items={[
                ["flame", "Röstfrisch", "Jeden Dienstag in Altona geröstet"],
                ["truck", "Schnell bei dir", "In 1–3 Werktagen, ab 39 € versandkostenfrei"],
              ]}
            />

            <AdvisorHint
              text={`Passt ${product.name} zu dir? Frag unseren Berater nach Alternativen oder der Zubereitung.`}
              question={`Was ist eine gute Alternative zu ${product.name}?`}
            />

            {(product.taste.acidity || product.taste.roast) && (
              <section
                aria-labelledby="taste-title"
                className="grid gap-4 rounded-lg bg-surface p-6"
              >
                <h2 id="taste-title" className="font-serif text-h3">
                  Geschmacksprofil
                </h2>
                <TasteProfile taste={product.taste} />
              </section>
            )}

            <section aria-labelledby="details-title" className="grid gap-4">
              <h2 id="details-title" className="font-serif text-h3">
                Details
              </h2>
              {/* Shopware sanitizes AllowHtml fields such as the description when they are saved. */}
              <div
                className="max-w-[65ch] text-body-lg [&_p+p]:mt-4"
                dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
              />
              {facts.length > 0 && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-body">
                  {facts.map(([term, value]) => (
                    <div key={term} className="contents">
                      <dt className="font-semibold">{term}</dt>
                      <dd className="text-ink-muted">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          </div>
        </div>
      </Container>

      {reviews.length > 0 && (
        <Container className="pt-20">
          <ReviewSection
            id="bewertungen"
            eyebrow="Das sagen andere"
            summary={product.rating}
            reviews={reviews}
          />
        </Container>
      )}

      {pairings.length > 0 && (
        <Container as="section" className="pt-20">
          <SectionHeading
            eyebrow="Passt gut zu"
            title={
              product.kind === "accessory" ? "Kaffees für dieses Zubehör" : "Das passende Zubehör"
            }
          />
          <ProductGrid wide>
            {pairings.map((pairing) => (
              <li key={pairing.id}>
                <ProductCard product={pairing} />
              </li>
            ))}
          </ProductGrid>
        </Container>
      )}
    </>
  );
}
