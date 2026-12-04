import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    __appTest: {
      unmount: () => void;
      getCommitCount: () => number;
    };
  }
}

test("does not commit a render or report an error when health resolves after unmount", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const pendingResponses: Array<() => Promise<void>> = [];

  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });

  await page.route("**/api/v1/health", async (route) => {
    await new Promise<void>((resolve) => {
      pendingResponses.push(async () => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ status: "ok" }),
        });
        resolve();
      });
    });
  });

  await page.goto("/test-fixtures/unmount.html");
  await expect.poll(() => pendingResponses.length).toBe(2);

  const commitsBeforeUnmount = await page.evaluate(() => window.__appTest.getCommitCount());
  await page.evaluate(() => window.__appTest.unmount());
  await expect(page.locator("#root")).toBeEmpty();

  await Promise.all(pendingResponses.map((releaseResponse) => releaseResponse()));
  await page.waitForTimeout(0);

  const commitsAfterResponse = await page.evaluate(() => window.__appTest.getCommitCount());

  expect(commitsAfterResponse).toBe(commitsBeforeUnmount);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
