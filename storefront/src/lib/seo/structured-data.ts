import type { ProductDetail } from "@tidenbohne/catalog";
import { SHOP } from "@/lib/shop";
import { absoluteUrl } from "@/lib/site";

/**
 * schema.org structured data (JSON-LD) for search engines. Pure builders,
 * rendered by <JsonLd>. Product images are left out until real photos exist.
 */

type Thing = Record<string, unknown>;

const availability = (available: boolean) =>
  available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#39": "'",
  nbsp: " ",
};

/** Plain text from the Shopware description: block tags become spaces, inline tags vanish. */
export function stripHtml(html: string): string {
  return html
    .replace(/<\/?(p|br|div|li|ul|ol|h[1-6])\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name: string) => ENTITIES[name] ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

export function productJsonLd(product: ProductDetail): Thing {
  const url = absoluteUrl(`/produkt/${product.slug}`);
  const prices = product.variants.map((variant) => variant.price.amount);
  const offers: Thing =
    product.variants.length > 0
      ? {
          "@type": "AggregateOffer",
          priceCurrency: "EUR",
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: product.variants.length,
          availability: availability(product.variants.some((variant) => variant.available)),
          url,
        }
      : {
          "@type": "Offer",
          priceCurrency: "EUR",
          price: product.price.amount,
          availability: availability(product.available),
          url,
        };
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: stripHtml(product.descriptionHtml),
    sku: product.productNumber,
    brand: { "@type": "Brand", name: SHOP.name },
    url,
    offers,
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; href?: string }>): Thing {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.href ? { item: absoluteUrl(item.href) } : {}),
    })),
  };
}

/** Site name and search box (sitelinks search) for the home page. */
export function websiteJsonLd(): Thing {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SHOP.name,
    url: absoluteUrl("/"),
    inLanguage: "de-DE",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${absoluteUrl("/suche")}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

/** Serializes for a <script> tag: "<" is escaped so content can never close the tag. */
export function serializeJsonLd(data: Thing): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
