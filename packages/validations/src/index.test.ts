import { describe, expect, it } from "vitest";
import { healthResponseSchema } from "./index";

describe("healthResponseSchema", () => {
  it("accepts the declared health response", () => {
    expect(healthResponseSchema.parse({ status: "ok" })).toEqual({ status: "ok" });
  });
  it("rejects unknown health states", () => {
    expect(healthResponseSchema.safeParse({ status: "degraded" }).success).toBe(false);
  });
});
