import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv, type ConfigEnv, type UserConfig } from "vite";
import { defineConfig } from "vitest/config";
import { parsePublicEnvironment } from "./src/config/public-env.ts";
import { parseViteEnvironment } from "./src/config/vite-env.ts";

type ViteConfigEnvironment = Pick<ConfigEnv, "command" | "mode">;

interface ViteConfigOptions {
  readonly envDir?: string;
  readonly processEnvironment?: Readonly<Record<string, string | undefined>>;
}

export function createViteConfig(
  { command, mode }: ViteConfigEnvironment,
  options: ViteConfigOptions = {},
): UserConfig {
  const processEnvironment = options.processEnvironment ?? process.env;
  const loadedEnvironment = loadEnv(mode, options.envDir ?? process.cwd(), "");
  const publicApiBaseUrl =
    processEnvironment.VITE_API_BASE_URL ?? loadedEnvironment.VITE_API_BASE_URL;
  const isCompileOnlyCiBuild =
    command === "build" && processEnvironment.CI === "true" && publicApiBaseUrl === undefined;
  const environmentMode = isCompileOnlyCiBuild
    ? "test"
    : command === "build" || mode === "production"
      ? "production"
      : mode === "test"
        ? "test"
        : "development";

  const viteEnvironment = parseViteEnvironment({
    WEB_PORT: processEnvironment.WEB_PORT ?? loadedEnvironment.WEB_PORT,
  });

  // Only CI builds without a public API URL are compile-only and use a separate output directory.
  parsePublicEnvironment({ VITE_API_BASE_URL: publicApiBaseUrl }, environmentMode);

  return {
    plugins: [react(), tailwindcss()],
    server: { host: "127.0.0.1", port: viteEnvironment.webPort, strictPort: true },
    build: { outDir: isCompileOnlyCiBuild ? "dist-ci" : "dist" },
    test: { environment: "node" },
  };
}

export default defineConfig((config) => createViteConfig(config));
