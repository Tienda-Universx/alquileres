import { expect, test } from "@playwright/test";

test("web renders and reports API connectivity", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Fundación del producto" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("conectada");
});
