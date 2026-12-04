import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { DEFAULT_API_BASE_URL, parsePublicEnv } from "./src/config/public-env";
import { parseViteEnv } from "./src/config/vite-env";

export default defineConfig(({ command, mode }) => {
  const loadedEnv = loadEnv(mode, process.cwd(), "");
  const environment = parseViteEnv({
    NODE_ENV:
      process.env.NODE_ENV ??
      (command === "build" ? "production" : (loadedEnv.NODE_ENV ?? mode)),
    WEB_PORT: process.env.WEB_PORT ?? loadedEnv.WEB_PORT,
  });

  // CI only builds a validation artifact; it does not deploy this local endpoint.
  const apiBaseUrl =
    loadedEnv.VITE_API_BASE_URL ??
    (command === "build" && process.env.CI === "true" ? DEFAULT_API_BASE_URL : undefined);
  const publicEnvironment = parsePublicEnv(
    { VITE_API_BASE_URL: apiBaseUrl },
    environment.nodeEnv,
  );

  return {
    plugins: [react(), tailwindcss()],
    define: {
      "import.meta.env.VITE_API_BASE_URL": JSON.stringify(publicEnvironment.apiBaseUrl),
    },
    server: {
      host: "127.0.0.1",
      port: environment.webPort,
      strictPort: true,
    },
    test: { environment: "node" },
  };
});
