import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";

test("runs in local workerd with an explicit synthetic binding", async () => {
  expect(env.TEST_MARKER).toBe("local-workers-vitest-only");

  const response = await exports.default.fetch(
    new Request("https://fase0.invalid/runtime"),
    env,
  );

  expect(response.status).toBe(200);
  await expect(response.json()).resolves.toEqual({
    runtime: "workerd",
    marker: "local-workers-vitest-only",
  });
});
