import { expect, test } from "@playwright/test";
import { mockAdvisor, storeProduct } from "./fixtures";

test("security headers on pages", async ({ request, isMobile }) => {
  test.skip(isMobile, "headers do not depend on the device");
  const response = await request.get("/");
  const headers = response.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("object-src 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-powered-by"]).toBeUndefined();
});

/** CSP violations and hydration errors show up as console errors. */
test("no console errors while shopping and asking the advisor", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  const product = await storeProduct("Speicherstadt Espresso");
  await mockAdvisor(page, {
    reply: "Probier den Speicherstadt Espresso.",
    recommendations: [{ product }],
  });

  await page.goto("/");
  await page.getByRole("textbox", { name: "Beschreib deinen Wunschkaffee" }).fill("Espresso");
  await page.getByRole("button", { name: "Beraten lassen" }).click();
  await expect(page.getByRole("dialog", { name: /Frag die Tidenbohne/ })).toContainText(
    "Probier den",
  );
  await page.keyboard.press("Escape");

  await page.goto("/kaffee/espresso?roestgrad=dunkel");
  await page.goto("/produkt/speicherstadt-espresso");
  await page.getByRole("button", { name: /^In den Warenkorb – Speicherstadt Espresso/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Im Warenkorb" })).toBeVisible();

  expect(errors).toEqual([]);
});
