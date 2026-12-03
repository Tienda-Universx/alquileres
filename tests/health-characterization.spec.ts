import { expect, test } from "@playwright/test";

test("shows the checking state until the health request resolves", async ({ page }) => {
  let releaseResponse: (() => void) | undefined;
  const responseGate = new Promise<void>((resolve) => {
    releaseResponse = resolve;
  });

  await page.route("**/api/v1/health", async (route) => {
    await responseGate;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ status: "ok" }),
    });
  });

  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("verificando");

  releaseResponse?.();
  await expect(page.getByRole("status")).toContainText("conectada");
});

test("shows the offline state when the health request fails", async ({ page }) => {
  await page.route("**/api/v1/health", (route) =>
    route.fulfill({ status: 503, body: "unavailable" }),
  );

  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("sin conexión");
});
