import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { parsePublicEnvironment } from "./src/config/public-env";
import { parseViteEnvironment } from "./src/config/vite-env";

export default defineConfig(({ command, mode }) => {
  const loadedEnvironment = loadEnv(mode, process.cwd(), "");
  const environmentMode =
    command === "build" || mode === "production"
      ? "production"
      : mode === "test"
        ? "test"
        : "development";

  const viteEnvironment = parseViteEnvironment({
    WEB_PORT: process.env.WEB_PORT ?? loadedEnvironment.WEB_PORT,
  });

  parsePublicEnvironment(
    {
      VITE_API_BASE_URL:
        process.env.VITE_API_BASE_URL ?? loadedEnvironment.VITE_API_BASE_URL,
    },
    environmentMode,
  );

  return {
    plugins: [react(), tailwindcss()],
    server: { host: "127.0.0.1", port: viteEnvironment.webPort, strictPort: true },
    test: { environment: "node" },
  };
});
