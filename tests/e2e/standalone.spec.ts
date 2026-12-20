import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";

test.beforeAll(() => {
  execFileSync(process.execPath, ["scripts/standalone.mjs"]);
});

test("standalone dashboard works offline and resumes a lesson after reload", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("requestfailed", (request) => errors.push(request.url().slice(0, 100)));
  await context.setOffline(true);
  await page.goto(pathToFileURL("DeutschLab.html").href);
  await expect(page).toHaveTitle(/DeutschLab/);
  await page.getByText("Start lesson").click();
  await page.getByText("2 Visual guide").click();
  await expect(page.getByText("Wo? · Dativ")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Wo? · Dativ")).toBeVisible();
  await page.goto(pathToFileURL("DeutschLab.html").href + "#/settings");
  await expect(page.getByText("Export backup")).toBeVisible();
  await expect(page.getByText("Enable offline access")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the two server entry points guide file users to the local app", async ({
  page,
}) => {
  for (const entry of ["index.html", "dist/index.html"]) {
    await page.goto(pathToFileURL(entry).href);
    await page.getByRole("link", { name: "Open DeutschLab.html" }).click();
    await expect(page.getByText("Start lesson")).toBeVisible();
  }
});
