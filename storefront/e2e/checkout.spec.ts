import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

async function addEspresso(page: Page) {
  await page.goto("/produkt/speicherstadt-espresso");
  await page.getByRole("button", { name: /^In den Warenkorb – Speicherstadt Espresso/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Im Warenkorb" })).toBeVisible();
}

test("guest checkout: validation, example data, order, empty cart afterwards", async ({ page }) => {
  await addEspresso(page);
  await page.goto("/kasse");
  await expect(page.getByRole("heading", { name: "Deine Bestellung" })).toBeVisible();
  await expect(page.getByRole("complementary")).toContainText("Speicherstadt Espresso");
  // Streaming briefly keeps a hidden copy of the content: check the visible one.
  await expect(page.getByText(/Bitte gib keine echten Daten ein/).first()).toBeVisible();

  // Empty form: field errors, focus on the first invalid field.
  await page.getByRole("button", { name: "Zahlungspflichtig bestellen" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Bitte prüf die markierten Angaben" }),
  ).toBeVisible();
  const email = page.getByRole("main").getByRole("textbox", { name: "E-Mail-Adresse" });
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Die Postleitzahl hat fünf Ziffern.")).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);

  await page.getByRole("button", { name: "Beispieldaten einfügen" }).click();
  await expect(page.getByRole("textbox", { name: "PLZ" })).toHaveValue("22767");
  await page.getByRole("button", { name: "Zahlungspflichtig bestellen" }).click();

  // Several Store API calls in a row; generous for a shared production server.
  await expect(page).toHaveURL(/\/kasse\/bestaetigung$/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Danke für deine Bestellung!");
  await expect(page.getByText("Bestellnummer")).toBeVisible();
  await expect(page.getByText("erika.musterfrau@example.com")).toBeVisible();

  // The session ended with the order: the next visit starts with an empty cart.
  await page.goto("/kasse");
  await expect(page.getByText("Dein Warenkorb ist leer.").first()).toBeVisible();
});

test("checkout without a cart shows the empty state", async ({ page }) => {
  await page.goto("/kasse");
  await expect(page.getByText("Dein Warenkorb ist leer.").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Kaffee entdecken" })).toBeVisible();
});

test("confirmation without an order", async ({ page }) => {
  await page.goto("/kasse/bestaetigung");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Keine aktuelle Bestellung");
});
