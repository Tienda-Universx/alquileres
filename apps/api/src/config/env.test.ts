import { describe, expect, it } from "vitest";
import { parseApiEnv } from "./env";

describe("parseApiEnv", () => {
  it("preserves the local development defaults", () => {
    expect(parseApiEnv({})).toEqual({
      nodeEnv: "development",
      host: "127.0.0.1",
      port: 3001,
    });
  });

  it("accepts explicit API settings", () => {
    expect(
      parseApiEnv({
        NODE_ENV: "development",
        API_HOST: "0.0.0.0",
        API_PORT: "4000",
      }),
    ).toEqual({
      nodeEnv: "development",
      host: "0.0.0.0",
      port: 4000,
    });
  });

  it("requires host and port outside development", () => {
    expect(() => parseApiEnv({ NODE_ENV: "production" })).toThrow(
      /API_HOST: is required outside development/,
    );
    expect(() => parseApiEnv({ NODE_ENV: "production", API_HOST: "api.example.test" })).toThrow(
      /API_PORT: is required outside development/,
    );
  });

  it("rejects unsupported NODE_ENV values", () => {
    expect(() => parseApiEnv({ NODE_ENV: "staging" })).toThrow(/NODE_ENV/);
  });

  it.each(["", "abc", "3001.5", "0", "65536", "1e3"])(
    "rejects invalid API_PORT value %s",
    (port) => {
      expect(() => parseApiEnv({ API_PORT: port })).toThrow(/API_PORT/);
    },
  );

  it("rejects an empty API_HOST", () => {
    expect(() => parseApiEnv({ API_HOST: "   " })).toThrow(/API_HOST/);
  });

  it("does not include invalid input values in error messages", () => {
    let message = "";

    try {
      parseApiEnv({ API_PORT: "private-value" });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }

    expect(message).toContain("API_PORT");
    expect(message).not.toContain("private-value");
  });
});
