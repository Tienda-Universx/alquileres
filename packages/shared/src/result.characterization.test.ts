import { describe, expect, it } from "vitest";
import type { Result } from "./index";

describe("Result discriminated union", () => {
  it("represents a successful value without an error member", () => {
    const result: Result<string, Error> = { ok: true, value: "ready" };

    expect(result).toEqual({ ok: true, value: "ready" });
    expect("error" in result).toBe(false);
  });

  it("represents an error without a value member", () => {
    const error = new Error("unavailable");
    const result: Result<string, Error> = { ok: false, error };

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe(error);
      expect("value" in result).toBe(false);
    }
  });
});
