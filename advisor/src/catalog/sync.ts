import type pg from "pg";
import type { CategoryNode, ProductDetail, ProductSummary } from "@tidenbohne/catalog";
import { toVector } from "../db/pool.js";
import type { EmbeddingProvider } from "../embeddings/provider.js";
import { buildDocument, contentHash } from "./document.js";
import type { ShopCatalog } from "./fetch.js";

export interface SyncResult {
  total: number;
  embedded: number;
  removed: number;
}

function findBySlug(nodes: CategoryNode[], slug: string): CategoryNode | undefined {
  for (const node of nodes) {
    if (node.slug === slug) return node;
    const child = findBySlug(node.children, slug);
    if (child) return child;
  }
  return undefined;
}

function toSummary(product: ProductDetail): ProductSummary {
  const {
    id,
    cartItemId,
    kind,
    productNumber,
    slug,
    name,
    flavor,
    roastLevel,
    acidity,
    price,
    available,
    hasVariants,
    badges,
  } = product;
  return {
    id,
    cartItemId,
    kind,
    productNumber,
    slug,
    name,
    flavor,
    roastLevel,
    acidity,
    price,
    available,
    hasVariants,
    badges,
  };
}

/**
 * Brings the advisor index in line with the shop: re-embeds only products
 * whose text changed, updates price/availability for all, removes products
 * that are gone. Runs in one transaction.
 */
export async function syncCatalog(
  pool: pg.Pool,
  embeddings: EmbeddingProvider,
  catalog: ShopCatalog,
): Promise<SyncResult> {
  const decafCategoryId = findBySlug(catalog.categories, "entkoffeiniert")?.id;
  const rows = catalog.products.map((product) => {
    const decaf = decafCategoryId ? product.categoryIds.includes(decafCategoryId) : false;
    const document = buildDocument(product, decaf);
    return { product, decaf, document, hash: contentHash(document, embeddings.model) };
  });

  const existing = new Map(
    (
      await pool.query<{ id: string; content_hash: string }>(
        "SELECT id, content_hash FROM products",
      )
    ).rows.map((r) => [r.id, r.content_hash]),
  );
  const changed = rows.filter((row) => existing.get(row.product.id) !== row.hash);
  const vectors =
    changed.length > 0 ? await embeddings.embedDocuments(changed.map((r) => r.document)) : [];
  const vectorById = new Map(changed.map((row, i) => [row.product.id, vectors[i]]));

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const { product, decaf, document, hash } of rows) {
      const values = [
        product.id,
        product.productNumber,
        product.slug,
        product.name,
        product.kind,
        product.price.amount,
        product.available,
        decaf,
        product.roastLevel ?? null,
        product.acidity ?? null,
        product.brewing,
        product.origin,
        product.flavor,
        JSON.stringify(toSummary(product)),
      ];
      const vector = vectorById.get(product.id);
      if (vector) {
        await client.query(
          `INSERT INTO products (id, product_number, slug, name, kind, price, available, decaf, roast_level, acidity,
             brewing, origin, flavor, summary, document, content_hash, embedding, embedding_model, synced_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18, now())
           ON CONFLICT (id) DO UPDATE SET product_number=$2, slug=$3, name=$4, kind=$5, price=$6, available=$7,
             decaf=$8, roast_level=$9, acidity=$10, brewing=$11, origin=$12, flavor=$13, summary=$14, document=$15,
             content_hash=$16, embedding=$17, embedding_model=$18, synced_at=now()`,
          [...values, document, hash, toVector(vector), embeddings.model],
        );
      } else {
        await client.query(
          `UPDATE products SET product_number=$2, slug=$3, name=$4, kind=$5, price=$6, available=$7, decaf=$8,
             roast_level=$9, acidity=$10, brewing=$11, origin=$12, flavor=$13, summary=$14, synced_at=now()
           WHERE id=$1`,
          values,
        );
      }
    }
    const ids = rows.map((r) => r.product.id);
    const removed = await client.query("DELETE FROM products WHERE NOT (id = ANY($1::text[]))", [
      ids,
    ]);
    await client.query("COMMIT");
    return { total: rows.length, embedded: changed.length, removed: removed.rowCount ?? 0 };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
