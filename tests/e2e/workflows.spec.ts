import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("mistake, resume, scheduled review and history", async ({ page }) => {
  await page.goto("./#/practice?topic=dat&count=1");
  await page.getByRole("combobox", { name: "Typ" }).selectOption("Kasus");
  await page.getByText("Start practice").click();
  await page.getByRole("button", { name: "Genitiv" }).click();
  await page.getByText("Check answer").click();
  await expect(page.getByText("Try once more")).toBeVisible();
  await page.goto("./#/revision");
  await expect(page.getByText("Mistake tracker · 1")).toBeVisible();
  await page.getByText("Review now").click();
  await page.getByText("Start practice").click();
  await page.getByRole("button", { name: "Dativ", exact: true }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByText("Resume").click();
  await page.getByText("Check answer").click();
  await expect(page.getByText("Correct", { exact: true })).toBeVisible();
  await page.getByText("Next", { exact: true }).click();
  await page.goto("./#/revision");
  await expect(page.getByText("Review history · 1")).toBeVisible();
  await expect(page.getByText("Nothing due.", { exact: false })).toBeVisible();
});
test("calculator changes", async ({ page }) => {
  await page.goto("./#/lab");
  await page.getByText("Adjektivendung", { exact: true }).click();
  const output = page.locator("section .well h2");
  await expect(output).toHaveText("dem guten Mann");
  await page.getByRole("combobox", { name: "Kasus" }).selectOption("Nominativ");
  await page
    .getByRole("combobox", { name: "Artikel" })
    .selectOption("unbestimmt");
  await expect(output).toHaveText("ein guter Mann");
});
test("export, reset and validated restore", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await page.goto("./#/notebook");
  await page.locator("textarea").fill("Meine Übung");
  await page.getByText("Save note").click();
  await expect(page.getByText("Meine Übung")).toBeVisible();
  await page.goto("./#/lesson/dat");
  await page.getByText("Bookmark", { exact: false }).click();
  await expect(page.getByText("★ Bookmark")).toBeVisible();
  await page.goto("./#/settings");
  const download = page.waitForEvent("download");
  await page.getByText("Export backup").click();
  const file = await (await download).path();
  const backup = JSON.parse(await readFile(file, "utf8"));
  expect(backup.data.notes).toHaveLength(1);
  await Promise.all([
    page.waitForEvent("load"),
    page.getByText("Reset progress").click(),
  ]);
  await page.goto("./#/notebook");
  await expect(page.getByText("Save a rule", { exact: false })).toBeVisible();
  await page.goto("./#/settings");
  await Promise.all([
    page.waitForEvent("load"),
    page.locator("input[type=file]").setInputFiles(file),
  ]);
  await page.goto("./#/notebook");
  await expect(page.getByText("Meine Übung")).toBeVisible();
  await expect(page.getByText("★ Dativ")).toBeVisible();
});
test("deep link and refresh", async ({ page }) => {
  await page.goto("./#/lesson/adj");
  await page.getByText("2 Visual guide").click();
  await expect(page.locator("table")).toBeVisible();
  await page.reload();
  await expect(page.locator("table")).toBeVisible();
  expect(page.url()).toContain("/deutsch-lab/#/lesson/adj");
});
test("all routes at phone width, all lab panels, dark mode and German", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["warning", "error"].includes(m.type())) errors.push(m.text());
  });
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of [
    "library",
    "roadmap",
    "visual",
    "lab",
    "revision",
    "analytics",
    "speaking",
    "notebook",
    "settings",
    "practice",
    "lesson/adj",
  ]) {
    await page.goto("./#/" + path);
    await page.reload();
    await expect(page.locator("main h1")).toBeVisible();
    const check = async () =>
      expect
        .soft(
          await page.evaluate(() => document.documentElement.scrollWidth),
          path,
        )
        .toBeLessThanOrEqual(360);
    await check();
    if (path === "visual" || path === "lab") {
      for (const button of await page
        .locator("main > div > .actions button")
        .all()) {
        await button.click();
        await check();
      }
    }
    if (path === "settings") {
      await page
        .getByRole("combobox", { name: "Design" })
        .selectOption("Dunkel");
      await page
        .getByRole("combobox", { name: "Sprache" })
        .selectOption("Deutsch");
      await expect(page.locator("html")).toHaveClass("dark");
    }
  }
  await page.getByText("2 Modell").click();
  await expect(page.locator("table")).toBeVisible();
  expect(errors).toEqual([]);
});
