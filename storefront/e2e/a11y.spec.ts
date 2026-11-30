import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { mockAdvisor, storeProduct } from "./fixtures";

// Reveal and drawer animations would leave elements half transparent while axe measures contrast.
test.use({ reducedMotion: "reduce" });

/** WCAG 2.1 A/AA rules; violations are listed by rule, element and help URL. */
async function expectNoViolations(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
  if (include) builder = builder.include(include);
  const { violations } = await builder.analyze();
  const report = violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(" ")).join("\n  ")}`,
  );
  expect(report, report.join("\n")).toEqual([]);
}

const PAGES = [
  ["home", "/"],
  ["category", "/kaffee"],
  ["subcategory with filters", "/kaffee/espresso?roestgrad=dunkel"],
  ["product", "/produkt/speicherstadt-espresso"],
  ["accessory", "/produkt/handmuehle-kaffeekapitaen"],
  ["search", "/suche?q=espresso"],
  ["empty search", "/suche?q=xyzxyz"],
  ["checkout", "/kasse"],
  ["legal page", "/impressum"],
  ["contact", "/kontakt"],
] as const;

for (const [name, path] of PAGES) {
  test(`a11y: ${name}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expectNoViolations(page);
  });
}

test("a11y: cart drawer with an item", async ({ page }) => {
  await page.goto("/produkt/speicherstadt-espresso");
  await page.getByRole("button", { name: /^In den Warenkorb – Speicherstadt Espresso/ }).click();
  await page.getByRole("button", { name: "Warenkorb ansehen" }).click();
  await expect(page.getByRole("dialog", { name: "Warenkorb" })).toBeVisible();
  await expectNoViolations(page);
});

test("a11y: advisor chat with a recommendation", async ({ page }) => {
  const product = await storeProduct("Speicherstadt Espresso");
  await mockAdvisor(page, {
    reply: "Probier den Speicherstadt Espresso.",
    recommendations: [{ product }],
    why: "Kräftig und schokoladig.",
  });
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Beschreib deinen Wunschkaffee" })
    .fill("Kräftiger Espresso");
  await page.getByRole("button", { name: "Beraten lassen" }).click();
  const chat = page.getByRole("dialog", { name: /Frag die Tidenbohne/ });
  await expect(chat).toContainText("Kräftig und schokoladig");
  await expectNoViolations(page);
});

test("a11y: mobile menu", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/");
  await page.getByRole("button", { name: /Menü/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoViolations(page);
});

test("keyboard: advisor chat traps focus and Escape closes it", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard flow on desktop");
  await mockAdvisor(page, { reply: "Moin!", recommendations: [] });
  await page.goto("/");
  await page.getByRole("textbox", { name: "Beschreib deinen Wunschkaffee" }).fill("Hallo");
  await page.keyboard.press("Enter");
  const chat = page.getByRole("dialog", { name: /Frag die Tidenbohne/ });
  await expect(chat).toBeVisible();
  await expect(chat.getByRole("textbox", { name: "Nachricht an den Berater" })).toBeFocused();
  // Native modal dialog: Tab cycles through the dialog and the browser UI
  // (activeElement = body), never into the inert page behind it.
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    const where = await chat.evaluate((el) =>
      el.contains(document.activeElement)
        ? "dialog"
        : document.activeElement === document.body
          ? "browser"
          : "page",
    );
    expect(where).not.toBe("page");
  }
  await page.keyboard.press("Escape");
  await expect(chat).toBeHidden();
});
