import { expect, test } from "@playwright/test";
import { mockAdvisor, storeProduct } from "./fixtures";

test("question in the hero → recommendation card → cart", async ({ page }) => {
  const product = await storeProduct("Brasilien Cerrado");
  const requests = await mockAdvisor(page, {
    reply: "Probier den Brasilien Cerrado, der ist mild und nussig.",
    recommendations: [{ product }],
    why: "Wenig Säure, passt gut zur French Press.",
  });

  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Beschreib deinen Wunschkaffee" })
    .fill("Milder Kaffee für die French Press");
  await page.getByRole("button", { name: "Beraten lassen" }).click();

  const chat = page.getByRole("dialog", { name: /Frag die Tidenbohne/ });
  await expect(chat).toBeVisible();
  await expect(chat).toContainText("Milder Kaffee für die French Press");
  await expect(chat).toContainText("mild und nussig");
  await expect(chat).toContainText("Wenig Säure");
  expect(requests[0]).toMatchObject({ message: "Milder Kaffee für die French Press", history: [] });

  await chat.getByRole("button", { name: /^In den Korb – Brasilien Cerrado/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Im Warenkorb" })).toBeVisible();

  // Follow-up sends the conversation so far.
  await chat
    .getByRole("textbox", { name: "Nachricht an den Berater" })
    .fill("Und etwas günstiger?");
  await chat.getByRole("button", { name: "Senden" }).click();
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[1]).toMatchObject({
    message: "Und etwas günstiger?",
    history: [{ role: "user", text: "Milder Kaffee für die French Press" }, { role: "assistant" }],
  });
});

test("honest no-match shows alternatives", async ({ page }) => {
  await mockAdvisor(page, {
    reply: "Tee führen wir leider nicht, aber Kaffee für jede Zubereitung.",
    recommendations: [],
    noMatch: { alternatives: [{ label: "Kaffee", href: "/kaffee" }] },
  });
  await page.goto("/");
  await page.getByRole("textbox", { name: "Beschreib deinen Wunschkaffee" }).fill("Habt ihr Tee?");
  await page.getByRole("button", { name: "Beraten lassen" }).click();

  const chat = page.getByRole("dialog", { name: /Frag die Tidenbohne/ });
  await expect(chat).toContainText("Tee führen wir leider nicht");
  await expect(chat.getByRole("link", { name: "Kaffee", exact: true })).toHaveAttribute(
    "href",
    "/kaffee",
  );
});

test("advisor errors show a friendly message", async ({ page }) => {
  await page.route("**/api/berater", (route) =>
    route.fulfill({
      status: 502,
      json: { error: "Ich bin gerade nicht erreichbar. Versuch es bitte gleich noch einmal." },
    }),
  );
  await page.goto("/");
  await page.getByRole("textbox", { name: "Beschreib deinen Wunschkaffee" }).fill("Espresso");
  await page.getByRole("button", { name: "Beraten lassen" }).click();
  await expect(page.getByRole("dialog", { name: /Frag die Tidenbohne/ })).toContainText(
    "nicht erreichbar",
  );
});
