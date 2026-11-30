import { type Page } from "@playwright/test";
import { mapProductSummary, type AdvisorResponse, type ProductSummary } from "@tidenbohne/catalog";

/** Loads a real product from the Store API, mapped like the advisor does. */
export async function storeProduct(slugTerm: string): Promise<ProductSummary> {
  const url = process.env.SHOPWARE_STORE_API_URL;
  const key = process.env.SHOPWARE_ACCESS_KEY;
  if (!url || !key) throw new Error("SHOPWARE_STORE_API_URL and SHOPWARE_ACCESS_KEY are required");
  const response = await fetch(`${url.replace(/\/+$/, "")}/search`, {
    method: "POST",
    headers: { "content-type": "application/json", "sw-access-key": key },
    body: JSON.stringify({
      search: slugTerm,
      limit: 1,
      associations: { properties: { associations: { group: {} } }, tags: {} },
    }),
  });
  if (!response.ok) throw new Error(`Store API ${response.status}`);
  const data = (await response.json()) as { elements: Parameters<typeof mapProductSummary>[0][] };
  const product = data.elements[0];
  if (!product) throw new Error(`No product for "${slugTerm}"`);
  return mapProductSummary(product);
}

/** Answers every advisor request in the browser with a fixed response (no LLM call). */
export async function mockAdvisor(page: Page, response: AdvisorResponse) {
  const requests: unknown[] = [];
  await page.route("**/api/berater", async (route) => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({ json: response });
  });
  return requests;
}
