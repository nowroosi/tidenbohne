/**
 * Prepares a freshly installed Shopware for the shop (CI, production server,
 * new local setups): a headless sales channel (German, EUR, Germany,
 * prepayment, standard shipping) and an integration for the Admin API.
 * Signs in with the admin user's password; writes the access key and the
 * integration credentials into the given env files without printing them.
 * Idempotent: an existing channel or working integration is reused.
 *
 * Usage: pnpm shopware:bootstrap -- --env-file=../../.env [--env-file=../../storefront/.env.local]
 * Needs SHOPWARE_URL and SHOPWARE_ADMIN_PASSWORD (SHOPWARE_ADMIN_USERNAME defaults to admin).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createAdminAPIClient } from "@shopware/api-client";
import { runScript } from "./admin.js";
import { readEnvValue, upsertEnv } from "./env-file.js";
import { requireEnv, shopwareUrl } from "./env.js";
import { stableId } from "./ids.js";

/** Sales channel type "Headless" (Defaults::SALES_CHANNEL_TYPE_API). */
const HEADLESS_TYPE_ID = "f183ee5650cf4bdb8a774337575067a6";
/** Default customer group (Defaults::FALLBACK_CUSTOMER_GROUP). */
const CUSTOMER_GROUP_ID = "cfbd5018d38d41d8adca10d94fc8bdd6";
const CHANNEL_NAME = "Tidenbohne Headless";
const INTEGRATION_LABEL = "Tidenbohne Tools";

type Row = { id: string } & Record<string, unknown>;
type Invoke = (
  operation: string,
  params?: { body?: unknown },
) => Promise<{ data: Record<string, unknown> }>;

function first(data: { data?: Row[] }, what: string): Row {
  const row = data.data?.[0];
  if (!row) throw new Error(`Shopware has no ${what}.`);
  return row;
}

runScript(async () => {
  const envFiles = process.argv
    .filter((arg) => arg.startsWith("--env-file="))
    .map((arg) => arg.slice("--env-file=".length));
  if (envFiles.length === 0) throw new Error("Pass at least one --env-file=<path>.");

  const client = createAdminAPIClient({
    baseURL: `${shopwareUrl()}/api`,
    credentials: {
      grant_type: "password",
      client_id: "administration",
      scope: "write",
      username: process.env.SHOPWARE_ADMIN_USERNAME?.trim() || "admin",
      password: requireEnv("SHOPWARE_ADMIN_PASSWORD"),
    },
  });
  const invoke = client.invoke as unknown as Invoke;
  const search = async (entity: string, body: Record<string, unknown>) =>
    (await invoke(`search post /search/${entity}`, { body: { limit: 1, ...body } })).data as {
      data?: Row[];
    };
  const eq = (field: string, value: unknown) => ({ type: "equals", field, value });

  const german = first(
    await search("language", { filter: [eq("locale.code", "de-DE")] }),
    "language de-DE",
  );
  const euro = first(await search("currency", { filter: [eq("isoCode", "EUR")] }), "currency EUR");
  const germany = first(await search("country", { filter: [eq("iso", "DE")] }), "country DE");
  const prepayment = first(
    await search("payment-method", { filter: [eq("technicalName", "payment_prepayment")] }),
    "prepayment method",
  );
  const shipping = first(
    await search("shipping-method", { filter: [eq("technicalName", "shipping_standard")] }),
    "standard shipping method",
  );
  const rootCategory = first(
    await search("category", { filter: [eq("parentId", null)], sort: [{ field: "createdAt" }] }),
    "root category",
  );

  // Methods and country must be active for the checkout.
  await invoke("sync post /_action/sync", {
    body: [
      {
        action: "upsert",
        entity: "payment_method",
        payload: [{ id: prepayment.id, active: true }],
      },
      { action: "upsert", entity: "shipping_method", payload: [{ id: shipping.id, active: true }] },
      {
        action: "upsert",
        entity: "country",
        payload: [{ id: germany.id, active: true, shippingAvailable: true }],
      },
    ],
  });

  const existing = (
    await search("sales-channel", {
      filter: [eq("typeId", HEADLESS_TYPE_ID), eq("name", CHANNEL_NAME)],
    })
  ).data?.[0];
  let accessKey = existing?.accessKey as string | undefined;
  if (!existing) {
    accessKey = (await invoke("generateKey get /_action/access-key/sales-channel")).data
      .accessKey as string;
    await invoke("createSalesChannel post /sales-channel", {
      body: {
        id: stableId("sales-channel", "headless"),
        typeId: HEADLESS_TYPE_ID,
        name: CHANNEL_NAME,
        accessKey,
        active: true,
        languageId: german.id,
        currencyId: euro.id,
        countryId: germany.id,
        paymentMethodId: prepayment.id,
        shippingMethodId: shipping.id,
        customerGroupId: CUSTOMER_GROUP_ID,
        navigationCategoryId: rootCategory.id,
        languages: [{ id: german.id }],
        currencies: [{ id: euro.id }],
        countries: [{ id: germany.id }],
        paymentMethods: [{ id: prepayment.id }],
        shippingMethods: [{ id: shipping.id }],
      },
    });
    console.log(`Created sales channel "${CHANNEL_NAME}".`);
  } else {
    console.log(`Sales channel "${CHANNEL_NAME}" exists.`);
  }

  // Reuse the integration from the first env file if it still exists.
  const firstEnv = existsSync(envFiles[0]!) ? readFileSync(envFiles[0]!, "utf8") : "";
  const knownClientId = readEnvValue(firstEnv, "SHOPWARE_ADMIN_CLIENT_ID");
  const knownSecret = readEnvValue(firstEnv, "SHOPWARE_ADMIN_CLIENT_SECRET");
  const knownIntegration =
    knownClientId && knownSecret
      ? (await search("integration", { filter: [eq("accessKey", knownClientId)] })).data?.[0]
      : undefined;

  const values: Record<string, string> = { SHOPWARE_ACCESS_KEY: accessKey as string };
  if (knownIntegration) {
    values.SHOPWARE_ADMIN_CLIENT_ID = knownClientId as string;
    values.SHOPWARE_ADMIN_CLIENT_SECRET = knownSecret as string;
    console.log(`Integration "${INTEGRATION_LABEL}" exists.`);
  } else {
    const keys = (await invoke("generateKey get /_action/access-key/intergration")).data as {
      accessKey: string;
      secretAccessKey: string;
    };
    await invoke("createIntegration post /integration", {
      body: {
        label: INTEGRATION_LABEL,
        accessKey: keys.accessKey,
        secretAccessKey: keys.secretAccessKey,
        admin: true,
      },
    });
    values.SHOPWARE_ADMIN_CLIENT_ID = keys.accessKey;
    values.SHOPWARE_ADMIN_CLIENT_SECRET = keys.secretAccessKey;
    console.log(`Created integration "${INTEGRATION_LABEL}".`);
  }

  for (const file of envFiles) {
    const content = existsSync(file) ? readFileSync(file, "utf8") : "";
    // The storefront only needs the access key; Admin API credentials stay out of it.
    const forFile = file.includes("storefront")
      ? { SHOPWARE_ACCESS_KEY: values.SHOPWARE_ACCESS_KEY as string }
      : values;
    writeFileSync(file, upsertEnv(content, forFile), { mode: 0o600 });
    console.log(`Wrote ${Object.keys(forFile).join(", ")} to ${file}.`);
  }
});
