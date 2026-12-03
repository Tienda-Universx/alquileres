import { describe, expect, it } from "vitest";
import type { Result } from "./index";

describe("Result", () => {
  it("models a successful result", () => {
    const result: Result<string, Error> = { ok: true, value: "ready" };
    expect(result.ok).toBe(true);
  });
});
