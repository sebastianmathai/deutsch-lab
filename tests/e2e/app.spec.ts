import { test, expect } from "@playwright/test";
test("dashboard through lesson, practice and analytics", async ({ page }) => {
  await page.goto("./");
  await expect(page).toHaveTitle(/DeutschLab/);
  await page.getByText("Start lesson").click();
  for (let i = 0; i < 4; i++)
    await page.getByRole("button", { name: "Next" }).click();
  await page.getByText("Complete lesson").click();
  await expect(page.getByText("Completed", { exact: false })).toBeVisible();
  await page.reload();
  await page.getByText("Practice now").click();
  await page
    .getByRole("combobox", { name: "Typ", exact: true })
    .selectOption("Auswahl");
  await page.getByRole("combobox", { name: "Anzahl" }).selectOption("5");
  await page.getByText("Start practice").click();
  for (let i = 0; i < 5; i++) {
    await page.locator(".token").first().click();
    await page.getByText("Check answer").click();
    await page.getByRole("button", { name: "Next" }).click();
  }
  await page.locator("main").getByText("Analytics").click();
  await expect(page.locator("main")).toContainText("5 Übungen");
});
test("layouts", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["warning", "error"].includes(m.type())) errors.push(m.text());
  });
  for (const width of [1440, 390, 360, 768, 1024, 1920]) {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
    await page.goto("./");
    await expect(page.getByText("Start lesson")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + width + ".png" });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  expect(errors).toEqual([]);
});
