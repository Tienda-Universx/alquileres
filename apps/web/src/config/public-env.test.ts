import { describe, expect, it } from "vitest";
import { DEFAULT_API_BASE_URL, parsePublicEnv } from "./public-env";

describe("parsePublicEnv", () => {
  it("preserves the local API URL default in development", () => {
    expect(parsePublicEnv({}, "development")).toEqual({
      apiBaseUrl: DEFAULT_API_BASE_URL,
    });
  });

  it("uses the local API URL default in test mode", () => {
    expect(parsePublicEnv({}, "test")).toEqual({
      apiBaseUrl: DEFAULT_API_BASE_URL,
    });
  });

  it("requires an explicit URL in production", () => {
    expect(() => parsePublicEnv({}, "production")).toThrow(/VITE_API_BASE_URL: is required/);
  });

  it("accepts an explicit HTTP(S) URL in production", () => {
    expect(
      parsePublicEnv({ VITE_API_BASE_URL: "https://api.example.test/api/v1" }, "production"),
    ).toEqual({ apiBaseUrl: "https://api.example.test/api/v1" });
  });

  it.each([
    "not-a-url",
    "/api/v1",
    "ftp://api.example.test/api/v1",
    "https://user:password@api.example.test/api/v1",
  ])("rejects an invalid public API URL: %s", (url) => {
    expect(() => parsePublicEnv({ VITE_API_BASE_URL: url }, "development")).toThrow(
      /VITE_API_BASE_URL/,
    );
  });

  it("does not retain server-only environment variables", () => {
    const parsed = parsePublicEnv(
      {
        VITE_API_BASE_URL: "https://api.example.test/api/v1",
        API_HOST: "server-private-host",
        API_PORT: "3001",
      },
      "production",
    );

    expect(parsed).toEqual({ apiBaseUrl: "https://api.example.test/api/v1" });
    expect(JSON.stringify(parsed)).not.toContain("server-private-host");
    expect(parsed).not.toHaveProperty("API_HOST");
    expect(parsed).not.toHaveProperty("API_PORT");
  });

  it("rejects unsupported Vite modes", () => {
    expect(() => parsePublicEnv({}, "staging")).toThrow(/MODE/);
  });
});
