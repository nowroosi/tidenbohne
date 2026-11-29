import pg from "pg";

/** One connection pool per process. */
export function createPool(databaseUrl: string): pg.Pool {
  return new pg.Pool({ connectionString: databaseUrl, max: 5 });
}

/** pgvector literal: [0.1,0.2,...] */
export function toVector(values: readonly number[]): string {
  return `[${values.join(",")}]`;
}
