/**
 * Removes the demo data that ships with the dockware image (sample products,
 * their images and manufacturers, sample categories and property groups, the
 * demo customer). Installation defaults stay untouched: root category
 * "Catalogue #1", sales channels, CMS layouts, theme media.
 *
 * Dry run by default; pass --apply to delete.
 * Usage: pnpm shopware:remove-demo-data [-- --apply]
 */
import {
  createAdminClient,
  drainMessageQueue,
  runScript,
  sync,
  type AdminClient,
} from "./admin.js";
import { CATEGORY_TREE, PROPERTY_GROUPS } from "./catalog.js";
import { ids } from "./ids.js";
import type { SyncOperation } from "./payload.js";

/** All dockware demo products use this product number prefix. */
const DEMO_PRODUCT_PREFIX = "SWDEMO";
/** Demo customer created by the dockware image. */
const DEMO_CUSTOMER_EMAILS = ["test@example.com"];
/** Demo entries not linked to a demo product (orphaned images, unused manufacturer). */
const DEMO_MEDIA_FILE_NAMES = ["shirt_blue_600x600", "shirt_red_600x600"];
const DEMO_MANUFACTURER_NAMES = ["shopware AG"];

interface Target {
  entity: string;
  label: string;
  items: { id: string; name: string }[];
}

type Row = Record<string, unknown> & { id: string };

async function search(client: AdminClient, entity: string, body: Record<string, unknown>) {
  // Generic search via the typed client; entity-specific response types are not needed here.
  const invoke = client.invoke as unknown as (
    operation: string,
    params: { body: Record<string, unknown> },
  ) => Promise<{ data: { data?: Row[] } }>;
  const { data } = await invoke(`search post /search/${entity}`, { body: { limit: 500, ...body } });
  return data.data ?? [];
}

async function collectTargets(client: AdminClient): Promise<Target[]> {
  const products = await search(client, "product", {
    filter: [{ type: "prefix", field: "productNumber", value: DEMO_PRODUCT_PREFIX }],
    associations: { media: {} },
  });
  const parents = products.filter((p) => p.parentId === null);
  const mediaIds = new Set(
    products.flatMap((p) =>
      ((p.media as { mediaId: string }[] | undefined) ?? []).map((m) => m.mediaId),
    ),
  );
  const manufacturerIds = new Set(
    products.map((p) => p.manufacturerId).filter((id): id is string => typeof id === "string"),
  );

  const media = await search(client, "media", {
    filter: [
      {
        type: "multi",
        operator: "or",
        queries: [
          ...(mediaIds.size
            ? [{ type: "equalsAny", field: "id", value: [...mediaIds].join("|") }]
            : []),
          { type: "equalsAny", field: "fileName", value: DEMO_MEDIA_FILE_NAMES.join("|") },
        ],
      },
    ],
  });
  const manufacturers = await search(client, "product-manufacturer", {
    filter: [
      {
        type: "multi",
        operator: "or",
        queries: [
          ...(manufacturerIds.size
            ? [{ type: "equalsAny", field: "id", value: [...manufacturerIds].join("|") }]
            : []),
          { type: "equalsAny", field: "name", value: DEMO_MANUFACTURER_NAMES.join("|") },
        ],
      },
    ],
  });

  // Children of foreign root categories (e.g. Food, Clothing below "Catalogue #1").
  // The roots themselves are referenced by the default sales channels and stay.
  const ownRootId = ids.category(CATEGORY_TREE.key);
  const foreignRoots = (
    await search(client, "category", {
      filter: [{ type: "equals", field: "parentId", value: null }],
    })
  ).filter((c) => c.id !== ownRootId);
  const categories = foreignRoots.length
    ? await search(client, "category", {
        filter: [
          { type: "equalsAny", field: "parentId", value: foreignRoots.map((c) => c.id).join("|") },
        ],
      })
    : [];

  const ownGroupIds = new Set(PROPERTY_GROUPS.map((g) => ids.propertyGroup(g.key)));
  const propertyGroups = (await search(client, "property-group", {})).filter(
    (g) => !ownGroupIds.has(g.id),
  );

  const customers = await search(client, "customer", {
    filter: [{ type: "equalsAny", field: "email", value: DEMO_CUSTOMER_EMAILS.join("|") }],
  });

  const named = (rows: Row[], key: string) =>
    rows.map((row) => ({ id: row.id, name: String(row[key] ?? row.id) }));

  return [
    // Variants are deleted together with their parent product.
    {
      entity: "product",
      label: "products (incl. variants)",
      items: named(parents, "productNumber"),
    },
    { entity: "media", label: "product images", items: named(media, "fileName") },
    { entity: "product_manufacturer", label: "manufacturers", items: named(manufacturers, "name") },
    { entity: "category", label: "categories (incl. children)", items: named(categories, "name") },
    { entity: "property_group", label: "property groups", items: named(propertyGroups, "name") },
    { entity: "customer", label: "customers", items: named(customers, "email") },
  ];
}

runScript(async () => {
  const apply = process.argv.includes("--apply");
  const client = createAdminClient();
  const targets = await collectTargets(client);

  for (const target of targets) {
    const names = target.items.map((item) => item.name).join(", ");
    console.log(`${target.label}: ${target.items.length}${names ? ` – ${names}` : ""}`);
  }

  const operations: SyncOperation[] = targets
    .filter((target) => target.items.length > 0)
    .map((target) => ({
      key: target.entity,
      action: "delete",
      entity: target.entity,
      payload: target.items.map(({ id }) => ({ id })),
    }));

  if (operations.length === 0) {
    console.log("No demo data found.");
    return;
  }
  if (!apply) {
    console.log("\nDry run. Nothing was deleted. Run with --apply to delete the items above.");
    return;
  }

  await sync(client, operations);
  const handled = await drainMessageQueue(client);
  console.log(`\nDeleted. indexing: ${handled} queued messages processed`);
});
