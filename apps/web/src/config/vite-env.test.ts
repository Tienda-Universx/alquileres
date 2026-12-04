import { describe, expect, it } from "vitest";
import { parseViteEnv } from "./vite-env";

describe("parseViteEnv", () => {
  it("preserves the local Vite port default", () => {
    expect(parseViteEnv({})).toEqual({
      nodeEnv: "development",
      webPort: 5173,
    });
  });

  it("accepts a configured port", () => {
    expect(parseViteEnv({ NODE_ENV: "development", WEB_PORT: "5180" })).toEqual({
      nodeEnv: "development",
      webPort: 5180,
    });
  });

  it("validates NODE_ENV", () => {
    expect(() => parseViteEnv({ NODE_ENV: "staging" })).toThrow(/NODE_ENV/);
  });

  it.each(["", "abc", "5173.5", "0", "65536", "1e3"])(
    "rejects invalid WEB_PORT value %s",
    (port) => {
      expect(() => parseViteEnv({ WEB_PORT: port })).toThrow(/WEB_PORT/);
    },
  );
});
