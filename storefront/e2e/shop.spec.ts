import { expect, test } from "@playwright/test";

test("category → product → weight → cart", async ({ page }) => {
  await page.goto("/kaffee/espresso");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Espresso");

  await page
    .getByRole("link", { name: /Speicherstadt Espresso/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/produkt\/speicherstadt-espresso$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Speicherstadt Espresso");

  await page.getByRole("radio", { name: /1 kg/ }).check();
  await page
    .getByRole("button", { name: "In den Warenkorb – Speicherstadt Espresso, 1 kg" })
    .click();

  const toast = page.getByRole("status").filter({ hasText: "Im Warenkorb" });
  await expect(toast).toBeVisible();
  await toast.getByRole("button", { name: "Warenkorb ansehen" }).click();

  const drawer = page.getByRole("dialog", { name: "Warenkorb" });
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("Speicherstadt Espresso");
  await expect(drawer).toContainText("1 kg");
});

test("search finds products by name", async ({ page }) => {
  await page.goto("/suche?q=yirgacheffe");
  await expect(page.getByRole("link", { name: /Äthiopien Yirgacheffe/ }).first()).toBeVisible();
});

/**
 * Unknown URLs are streamed: the status is sent before notFound() runs. Every
 * response carries noindex; once Next knows the path is missing (from the
 * second request on), crawlers get a real 404. See docs/decisions.md (026).
 */
const CRAWLER = {
  "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
};

test("unknown pages: not-found page with noindex, 404 for crawlers", async ({ page, request }) => {
  await page.goto("/produkt/gibt-es-nicht");
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  for (const path of ["/produkt/gibt-es-nicht", "/kaffee/gibt-es-nicht"]) {
    const first = await request.get(path, { headers: CRAWLER });
    expect(await first.text(), path).toMatch(/<meta name="robots" content="noindex"/);
    const again = await request.get(path, { headers: CRAWLER });
    expect(again.status(), path).toBe(404);
  }
});

test("a page number beyond the last page shows the first page", async ({ page }) => {
  const response = await page.goto("/kaffee/espresso?seite=99");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Espresso");
  await expect(page.getByRole("link", { name: /Speicherstadt Espresso/ }).first()).toBeVisible();
});
