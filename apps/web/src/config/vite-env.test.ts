import { describe, expect, it } from "vitest";
import { parseViteEnvironment } from "./vite-env";

describe("parseViteEnvironment", () => {
  it("preserves the local web port default", () => {
    expect(parseViteEnvironment({})).toEqual({ webPort: 5173 });
  });

  it("accepts an explicit web port", () => {
    expect(parseViteEnvironment({ WEB_PORT: "5174" })).toEqual({ webPort: 5174 });
  });

  it.each(["", "abc", "1.5", "0", "65536"])("rejects invalid WEB_PORT %s", (port) => {
    expect(() => parseViteEnvironment({ WEB_PORT: port })).toThrow(/WEB_PORT/);
  });

  it("does not expose unrelated environment values", () => {
    const configuration = parseViteEnvironment({
      WEB_PORT: "5173",
      PRIVATE_API_TOKEN: "must-not-escape",
    });

    expect(configuration).toEqual({ webPort: 5173 });
    expect(JSON.stringify(configuration)).not.toContain("must-not-escape");
  });
});
