import { test, expect } from "@playwright/test";
test("offline opt-in and cached lesson refresh", async ({ page, context }) => {
  await page.goto("./#/settings");
  await page.getByText("Enable offline access").click();
  await expect(page.getByText("Disable offline access")).toBeVisible();
  await context.setOffline(true);
  await page.goto("./#/lesson/wechsel");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Wechselpräpositionen" }),
  ).toBeVisible();
  await page.getByText("2 Visual guide").click();
  await expect(page.getByText("Wo? · Dativ")).toBeVisible();
});
