import type { MetadataRoute } from "next";
import type { CategoryNode } from "@tidenbohne/catalog";
import { getAllProductSlugs, getCategoryTree } from "@/lib/catalog/queries";
import { absoluteUrl } from "@/lib/site";

const CONTENT_PAGES = ["/versand", "/kontakt", "/impressum", "/datenschutz", "/agb", "/widerruf"];

/** Home, all categories, all products and the content pages (search and checkout are noindex). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [tree, slugs] = await Promise.all([getCategoryTree(), getAllProductSlugs()]);
  const categories: string[] = [];
  const walk = (nodes: CategoryNode[]) => {
    for (const node of nodes) {
      categories.push(node.path);
      walk(node.children);
    }
  };
  walk(tree);

  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    ...categories.map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...slugs.map((slug) => ({
      url: absoluteUrl(`/produkt/${slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...CONTENT_PAGES.map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
  ];
}
