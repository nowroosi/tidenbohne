import { expect, test } from "@playwright/test";

/** Example reviews come from the seed (tools/shopware/data/reviews.json). */

test("home page: reviews section with average, example notice and badges", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#bewertungen");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText(/^\d,\d von 5$/);
  await expect(section.getByRole("img", { name: /von 5 Sternen, \d+ Bewertungen/ })).toBeVisible();
  await expect(section.getByText("Beispielbewertungen:")).toBeVisible();
  const cards = section.getByRole("figure");
  await expect(cards).toHaveCount(3);
  for (const card of await cards.all()) {
    await expect(card.getByText("Beispiel", { exact: true })).toBeVisible();
  }
  // Each card links to the reviewed product.
  await cards.first().getByRole("link").click();
  await expect(page).toHaveURL(/\/produkt\//);
});

test("product card shows the rating with its accessible name", async ({ page }) => {
  await page.goto("/kaffee/espresso");
  const card = page.getByRole("article").filter({ hasText: "Speicherstadt Espresso" });
  await expect(
    card.getByRole("img", { name: /^\d,\d von 5 Sternen, 3 Bewertungen$/ }),
  ).toBeVisible();
});

test("product page: rating links to the labeled reviews", async ({ page }) => {
  await page.goto("/produkt/speicherstadt-espresso");
  await page.getByRole("link", { name: "Bewertungen lesen" }).click();
  await expect(page).toHaveURL(/#bewertungen$/);
  const section = page.locator("#bewertungen");
  await expect(section.getByRole("figure")).toHaveCount(3);
  await expect(section.getByText("Beispielbewertungen:")).toBeVisible();
  await expect(section.getByText("Siebträger").first()).toBeVisible();
});

test("products without reviews show neither stars nor a reviews section", async ({ page }) => {
  await page.goto("/produkt/handmuehle-kaffeekapitaen");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Handmühle Kaffeekapitän");
  await expect(page.locator("#bewertungen")).toHaveCount(0);
  // Coffee cards under "Passt gut zu" carry their own stars; the product itself has none.
  await expect(page.getByRole("link", { name: "Bewertungen lesen" })).toHaveCount(0);
});
