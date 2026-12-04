import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createViteConfig } from "../../vite.config";

async function withEnvironmentFiles(
  files: Readonly<Record<string, string>>,
  run: (environmentDirectory: string) => Promise<void>,
): Promise<void> {
  const environmentDirectory = await mkdtemp(join(tmpdir(), "alquileres-vite-env-"));

  try {
    for (const [filename, content] of Object.entries(files)) {
      await writeFile(join(environmentDirectory, filename), content, "utf8");
    }

    await run(environmentDirectory);
  } finally {
    await rm(environmentDirectory, { force: true, recursive: true });
  }
}

describe("Vite configuration integration", () => {
  beforeEach(() => {
    // loadEnv also reads matching process variables; keep these tests isolated from the runner.
    vi.stubEnv("WEB_PORT", undefined);
    vi.stubEnv("VITE_API_BASE_URL", undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("loads mode-specific variables from .env files through loadEnv", async () => {
    await withEnvironmentFiles(
      {
        ".env.development": [
          "WEB_PORT=5174",
          "VITE_API_BASE_URL=https://api.development.example.test/api/v1",
        ].join("\n"),
      },
      async (envDir) => {
        const config = createViteConfig(
          { command: "serve", mode: "development" },
          { envDir, processEnvironment: {} },
        );

        expect(config.server?.port).toBe(5174);
      },
    );
  });

  it("gives process environment variables precedence over .env values", async () => {
    await withEnvironmentFiles(
      {
        ".env.development": ["WEB_PORT=5174", "VITE_API_BASE_URL=not-a-valid-url"].join("\n"),
      },
      async (envDir) => {
        const config = createViteConfig(
          { command: "serve", mode: "development" },
          {
            envDir,
            processEnvironment: {
              WEB_PORT: "5175",
              VITE_API_BASE_URL: "https://api.process.example.test/api/v1",
            },
          },
        );

        expect(config.server?.port).toBe(5175);
      },
    );
  });

  it("uses test-mode configuration without requiring a production API URL", async () => {
    await withEnvironmentFiles(
      { ".env.test": "WEB_PORT=5180" },
      async (envDir) => {
        const config = createViteConfig(
          { command: "serve", mode: "test" },
          { envDir, processEnvironment: {} },
        );

        expect(config.server?.port).toBe(5180);
      },
    );
  });

  it("requires a public API URL for a non-CI production build", async () => {
    await withEnvironmentFiles({}, async (envDir) => {
      expect(() =>
        createViteConfig(
          { command: "build", mode: "production" },
          { envDir, processEnvironment: { CI: "false" } },
        ),
      ).toThrow(/VITE_API_BASE_URL/);
    });
  });

  it("accepts a valid production URL from the mode-specific env file", async () => {
    await withEnvironmentFiles(
      {
        ".env.production": "VITE_API_BASE_URL=https://api.production.example.test/api/v1",
      },
      async (envDir) => {
        const config = createViteConfig(
          { command: "build", mode: "production" },
          { envDir, processEnvironment: { CI: "false" } },
        );

        expect(config.build?.outDir).toBe("dist");
      },
    );
  });

  it("rejects invalid public URLs and invalid Vite ports", async () => {
    await withEnvironmentFiles({}, async (envDir) => {
      expect(() =>
        createViteConfig(
          { command: "build", mode: "production" },
          {
            envDir,
            processEnvironment: {
              CI: "false",
              VITE_API_BASE_URL: "not-a-valid-url",
            },
          },
        ),
      ).toThrow(/VITE_API_BASE_URL/);

      expect(() =>
        createViteConfig(
          { command: "serve", mode: "development" },
          { envDir, processEnvironment: { WEB_PORT: "70000" } },
        ),
      ).toThrow(/WEB_PORT/);
    });
  });

  it("isolates CI compile-only output from deployable production output", async () => {
    await withEnvironmentFiles({}, async (envDir) => {
      const config = createViteConfig(
        { command: "build", mode: "production" },
        { envDir, processEnvironment: { CI: "true" } },
      );

      expect(config.build?.outDir).toBe("dist-ci");
    });
  });

  it("does not treat an invalid URL in CI as a compile-only build", async () => {
    await withEnvironmentFiles({}, async (envDir) => {
      expect(() =>
        createViteConfig(
          { command: "build", mode: "production" },
          {
            envDir,
            processEnvironment: {
              CI: "true",
              VITE_API_BASE_URL: "not-a-valid-url",
            },
          },
        ),
      ).toThrow(/VITE_API_BASE_URL/);
    });
  });

  it("uses deployable output when a CI build has an explicit valid production URL", async () => {
    await withEnvironmentFiles({}, async (envDir) => {
      const config = createViteConfig(
        { command: "build", mode: "production" },
        {
          envDir,
          processEnvironment: {
            CI: "true",
            VITE_API_BASE_URL: "https://api.production.example.test/api/v1",
          },
        },
      );

      expect(config.build?.outDir).toBe("dist");
    });
  });
});
