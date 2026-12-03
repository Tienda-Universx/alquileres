import { describe, expect, it } from "vitest";
import { checkHealth } from "./health-check";

describe("checkHealth", () => {
  it("returns the application health status", () => {
    expect(checkHealth()).toEqual({ status: "ok" });
  });
});
