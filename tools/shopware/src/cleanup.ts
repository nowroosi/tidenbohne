/**
 * Retention for the public demo: orders and guest customers older than a
 * given age are deleted (default 24 hours). Pure helpers, used by
 * cleanup-demo-orders.ts and covered by unit tests.
 */

export const DEFAULT_MAX_AGE_HOURS = 24;

export function parseMaxAgeHours(args: string[]): number {
  const flag = args.find((arg) => arg.startsWith("--older-than-hours="));
  if (!flag) return DEFAULT_MAX_AGE_HOURS;
  const hours = Number(flag.split("=")[1]);
  if (!Number.isFinite(hours) || hours < 0) throw new Error(`Invalid ${flag}`);
  return hours;
}

/** Admin API search criteria: entities created before `now - hours`. */
export function olderThan(now: Date, hours: number, extra: Record<string, unknown>[] = []) {
  const cutoff = new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();
  return {
    limit: 500,
    filter: [{ type: "range", field: "createdAt", parameters: { lt: cutoff } }, ...extra],
  };
}

/** Guest accounts only: registered customers (none exist in the demo) stay untouched. */
export const GUEST_FILTER = { type: "equals", field: "guest", value: true };
