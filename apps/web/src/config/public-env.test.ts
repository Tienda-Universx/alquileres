import { describe, expect, it } from "vitest";
import { parsePublicEnvironment } from "./public-env";

describe("parsePublicEnvironment", () => {
  it("preserves the local API URL default in development", () => {
    expect(parsePublicEnvironment({}, "development")).toEqual({
      apiBaseUrl: "http://127.0.0.1:3001/api/v1",
    });
  });

  it("preserves the local API URL default in tests", () => {
    expect(parsePublicEnvironment({}, "test")).toEqual({
      apiBaseUrl: "http://127.0.0.1:3001/api/v1",
    });
  });

  it("accepts an explicit HTTP API URL", () => {
    expect(
      parsePublicEnvironment(
        { VITE_API_BASE_URL: "https://api.example.test/api/v1" },
        "production",
      ),
    ).toEqual({ apiBaseUrl: "https://api.example.test/api/v1" });
  });

  it("requires an explicit API URL in production", () => {
    expect(() => parsePublicEnvironment({}, "production")).toThrow(/VITE_API_BASE_URL/);
  });

  it("rejects malformed URLs and non-HTTP protocols", () => {
    expect(() => parsePublicEnvironment({ VITE_API_BASE_URL: "not-a-url" }, "development")).toThrow(
      /VITE_API_BASE_URL/,
    );
    expect(() =>
      parsePublicEnvironment({ VITE_API_BASE_URL: "ftp://api.example.test" }, "development"),
    ).toThrow(/VITE_API_BASE_URL/);
  });

  it("rejects URLs containing embedded credentials", () => {
    expect(() =>
      parsePublicEnvironment(
        { VITE_API_BASE_URL: "https://user:password@api.example.test/api/v1" },
        "production",
      ),
    ).toThrow(/credentials/);
  });

  it("rejects server-only variables instead of accepting them as public configuration", () => {
    expect(() =>
      parsePublicEnvironment(
        {
          VITE_API_BASE_URL: "http://127.0.0.1:3001/api/v1",
          API_HOST: "127.0.0.1",
          PRIVATE_API_TOKEN: "must-not-escape",
        },
        "development",
      ),
    ).toThrow(/Unrecognized key/);
  });
});
