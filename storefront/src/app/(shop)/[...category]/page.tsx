import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs, type Crumb } from "@/components/listing/Breadcrumbs";
import { CategoryListing } from "@/components/listing/CategoryListing";
import { ListingSkeleton } from "@/components/listing/ListingSkeleton";
import { Skeleton } from "@/components/ui/Skeleton";
import { getCategoryByPath, getCategoryTree } from "@/lib/catalog/queries";
import type { CategoryNode } from "@/lib/catalog/types";

/** All category paths are known at build time (e.g. /kaffee/espresso). */
export async function generateStaticParams() {
  const paths: { category: string[] }[] = [];
  const walk = (nodes: CategoryNode[]) => {
    for (const node of nodes) {
      paths.push({ category: node.path.split("/").filter(Boolean) });
      walk(node.children);
    }
  };
  walk(await getCategoryTree());
  return paths;
}

export async function generateMetadata({ params }: PageProps<"/[...category]">): Promise<Metadata> {
  const category = await getCategoryByPath((await params).category);
  return category ? { title: category.name } : {};
}

function crumbsFor(tree: CategoryNode[], segments: string[]): Crumb[] {
  const crumbs: Crumb[] = [{ name: "Startseite", href: "/" }];
  let level = tree;
  segments.forEach((segment, index) => {
    const node = level.find((c) => c.slug === segment);
    if (!node) return;
    crumbs.push({ name: node.name, href: index < segments.length - 1 ? node.path : undefined });
    level = node.children;
  });
  return crumbs;
}

/**
 * The route's shell is shared by all categories, so URL data (params,
 * searchParams) is read inside <Suspense>: navigating shows the placeholder
 * instantly, prerendered categories still ship as static HTML.
 */
export default function CategoryPage({ params, searchParams }: PageProps<"/[...category]">) {
  return (
    <Suspense fallback={<CategoryPageSkeleton />}>
      <CategoryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function CategoryPageSkeleton() {
  return (
    <>
      <div className="bg-surface">
        <Container className="pt-16 pb-10">
          <Skeleton className="h-12 w-1/3" />
        </Container>
      </div>
      <Container className="pt-8 md:pt-10">
        <ListingSkeleton />
      </Container>
    </>
  );
}

async function CategoryContent({
  params,
  searchParams,
}: Pick<PageProps<"/[...category]">, "params" | "searchParams">) {
  const segments = (await params).category;
  const [tree, category] = await Promise.all([getCategoryTree(), getCategoryByPath(segments)]);
  if (!category) notFound();

  return (
    <>
      <div className="bg-surface">
        <Container className="pb-10">
          <Breadcrumbs items={crumbsFor(tree, segments)} />
          <h1 className="font-serif text-h1">{category.name}</h1>
          {category.children.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label={`Bereiche in ${category.name}`}>
              {category.children.map((child) => (
                <li key={child.id}>
                  <Link
                    href={child.path}
                    className="inline-flex h-(--control-md) items-center rounded-full border-[1.5px] border-border-strong bg-surface-raised px-5 text-label hover:border-primary hover:text-primary focus-visible:focus-ring"
                  >
                    {child.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </div>
      <Container className="pt-8 md:pt-10">
        <Suspense fallback={<ListingSkeleton />}>
          <CategoryListing
            categoryId={category.id}
            basePath={category.path}
            searchParams={searchParams}
          />
        </Suspense>
      </Container>
    </>
  );
}
