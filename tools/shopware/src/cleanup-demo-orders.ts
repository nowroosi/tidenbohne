/**
 * Deletes demo orders and guest customers older than 24 hours (the checkout
 * asks visitors not to enter real data; this keeps whatever they entered
 * short-lived). Runs daily in production.
 *
 * Dry run by default; pass --apply to delete.
 * Usage: pnpm shopware:cleanup-orders [-- --apply] [-- --older-than-hours=24]
 */
import { createAdminClient, runScript, sync, type AdminClient } from "./admin.js";
import { GUEST_FILTER, olderThan, parseMaxAgeHours } from "./cleanup.js";

type Row = { id: string } & Record<string, unknown>;

async function search(client: AdminClient, entity: string, body: Record<string, unknown>) {
  const invoke = client.invoke as unknown as (
    operation: string,
    params: { body: Record<string, unknown> },
  ) => Promise<{ data: { data?: Row[] } }>;
  const { data } = await invoke(`search post /search/${entity}`, { body });
  return data.data ?? [];
}

runScript(async () => {
  const apply = process.argv.includes("--apply");
  const hours = parseMaxAgeHours(process.argv);
  const client = createAdminClient();
  const now = new Date();

  const orders = await search(client, "order", olderThan(now, hours));
  const guests = await search(client, "customer", olderThan(now, hours, [GUEST_FILTER]));
  console.log(
    `${orders.length} order(s) and ${guests.length} guest customer(s) older than ${hours} h` +
      (orders.length ? `: ${orders.map((o) => o.orderNumber).join(", ")}` : ""),
  );
  if (!apply) {
    console.log("Dry run. Pass --apply to delete.");
    return;
  }
  // Orders first: they reference the customer. Line items, deliveries and
  // transactions are deleted with the order (cascade).
  const operations = [
    ...(orders.length
      ? [
          {
            key: "delete-orders",
            action: "delete" as const,
            entity: "order",
            payload: orders.map((o) => ({ id: o.id })),
          },
        ]
      : []),
    ...(guests.length
      ? [
          {
            key: "delete-guests",
            action: "delete" as const,
            entity: "customer",
            payload: guests.map((c) => ({ id: c.id })),
          },
        ]
      : []),
  ];
  if (operations.length) await sync(client, operations);
  console.log("Deleted.");
});
