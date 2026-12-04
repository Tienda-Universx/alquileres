import { describe, expect, it } from "vitest";
import { parseApiEnvironment } from "./env";

describe("parseApiEnvironment", () => {
  it("preserves the local defaults", () => {
    expect(parseApiEnvironment({})).toEqual({
      nodeEnv: "development",
      host: "127.0.0.1",
      port: 3001,
    });
  });

  it("accepts explicit API settings", () => {
    expect(
      parseApiEnvironment({
        NODE_ENV: "test",
        API_HOST: "localhost",
        API_PORT: "4321",
      }),
    ).toEqual({
      nodeEnv: "test",
      host: "localhost",
      port: 4321,
    });
  });

  it("requires explicit host and port in production", () => {
    expect(() => parseApiEnvironment({ NODE_ENV: "production" })).toThrow(/API_HOST/);
    expect(() => parseApiEnvironment({ NODE_ENV: "production", API_HOST: "0.0.0.0" })).toThrow(
      /API_PORT/,
    );
  });

  it.each(["", "abc", "1.5", "0", "65536"])("rejects invalid API_PORT %s", (port) => {
    expect(() => parseApiEnvironment({ API_PORT: port })).toThrow(/API_PORT/);
  });

  it("rejects an empty API_HOST", () => {
    expect(() => parseApiEnvironment({ API_HOST: "   " })).toThrow(/API_HOST/);
  });

  it("rejects unsupported NODE_ENV values", () => {
    expect(() => parseApiEnvironment({ NODE_ENV: "staging" })).toThrow(/NODE_ENV/);
  });

  it("does not copy unrelated server variables into the parsed configuration", () => {
    const configuration = parseApiEnvironment({
      PRIVATE_API_TOKEN: "must-not-escape",
      INTERNAL_SETTING: "private",
    });

    expect(configuration).toEqual({
      nodeEnv: "development",
      host: "127.0.0.1",
      port: 3001,
    });
    expect(JSON.stringify(configuration)).not.toContain("must-not-escape");
  });

  it("does not include invalid environment values in error messages", () => {
    let message = "";

    try {
      parseApiEnvironment({ API_PORT: "sensitive-invalid-value" });
    } catch (error) {
      if (error instanceof Error) message = error.message;
    }

    expect(message).toContain("API_PORT");
    expect(message).not.toContain("sensitive-invalid-value");
  });
});
