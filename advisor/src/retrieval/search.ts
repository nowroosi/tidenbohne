import type pg from "pg";
import type { ProductSummary } from "@tidenbohne/catalog";
import { toVector } from "../db/pool.js";
import type { SearchFilters } from "./filters.js";

export interface Candidate {
  summary: ProductSummary;
  document: string;
  decaf: boolean;
  brewing: string[];
  origin: string[];
  /** Cosine similarity, 0..1 */
  score: number;
}

/** Values that exist in the index, offered to the LLM as the allowed filter values. */
export interface Facets {
  brewing: string[];
  roastLevel: string[];
  acidity: string[];
  origin: string[];
}

export async function loadFacets(pool: pg.Pool): Promise<Facets> {
  const { rows } = await pool.query<{
    brewing: string[];
    roast: string[];
    acidity: string[];
    origin: string[];
  }>(
    `SELECT
       ARRAY(SELECT DISTINCT unnest(brewing) FROM products ORDER BY 1) AS brewing,
       ARRAY(SELECT DISTINCT roast_level FROM products WHERE roast_level IS NOT NULL ORDER BY 1) AS roast,
       ARRAY(SELECT DISTINCT acidity FROM products WHERE acidity IS NOT NULL ORDER BY 1) AS acidity,
       ARRAY(SELECT DISTINCT unnest(origin) FROM products ORDER BY 1) AS origin`,
  );
  const row = rows[0];
  return {
    brewing: row?.brewing ?? [],
    roastLevel: row?.roast ?? [],
    acidity: row?.acidity ?? [],
    origin: row?.origin ?? [],
  };
}

/** Builds the WHERE clause for the hard filters; parameters start after the vector ($1). */
export function buildWhere(
  filters: SearchFilters,
  onlyAvailable: boolean,
): { clause: string; params: unknown[] } {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    // $1 is the query vector, so filter parameters start at $2.
    where.push(sql.replace("?", `$${params.length + 1}`));
  };
  if (onlyAvailable) where.push("available");
  if (filters.maxPrice !== null) add("price <= ?", filters.maxPrice);
  if (filters.minPrice !== null) add("price >= ?", filters.minPrice);
  if (filters.kind) add("kind = ?", filters.kind);
  if (filters.decaf !== null) add("decaf = ?", filters.decaf);
  if (filters.brewing.length) add("brewing && ?::text[]", filters.brewing);
  if (filters.origin.length) add("origin && ?::text[]", filters.origin);
  if (filters.roastLevel.length) add("roast_level = ANY(?::text[])", filters.roastLevel);
  if (filters.acidity.length) add("acidity = ANY(?::text[])", filters.acidity);
  return { clause: where.length ? `WHERE ${where.join(" AND ")}` : "", params };
}

/**
 * Hard filters in SQL, then nearest neighbours by cosine distance. Only
 * available products by default: recommending something sold out helps no one.
 */
export async function searchProducts(
  pool: pg.Pool,
  queryVector: number[],
  filters: SearchFilters,
  options: { limit?: number; onlyAvailable?: boolean } = {},
): Promise<Candidate[]> {
  const { clause, params } = buildWhere(filters, options.onlyAvailable ?? true);
  const limitParam = `$${params.length + 2}`;
  const { rows } = await pool.query<{
    summary: ProductSummary;
    document: string;
    decaf: boolean;
    brewing: string[];
    origin: string[];
    score: number;
  }>(
    `SELECT summary, document, decaf, brewing, origin, 1 - (embedding <=> $1) AS score
       FROM products
      ${clause}
      ORDER BY embedding <=> $1
      LIMIT ${limitParam}`,
    [toVector(queryVector), ...params, options.limit ?? 6],
  );
  return rows.map((row) => ({ ...row, score: Number(row.score) }));
}
