/**
 * URL slug: lowercase ASCII, German umlauts transliterated, words joined by "-".
 * Must stay identical to slugify() in tools/shopware/src/catalog.ts, which
 * writes the product slugs into Shopware.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
