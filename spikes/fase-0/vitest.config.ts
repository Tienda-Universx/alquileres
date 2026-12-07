import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      main: "./src/worker.ts",
      remoteBindings: false,
      miniflare: {
        compatibilityDate: "2026-12-07",
        bindings: {
          TEST_MARKER: "local-workers-vitest-only",
        },
      },
    }),
  ],
  test: {
    include: ["src/worker.test.ts"],
    testTimeout: 30_000,
  },
});
