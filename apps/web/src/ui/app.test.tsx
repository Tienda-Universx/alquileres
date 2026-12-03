import { describe, expect, it } from "vitest";
import { createApiClient } from "@alquileres/api-client";

describe("web API boundary", () => {
  it("creates an API client from a base URL", () => {
    expect(createApiClient("http://localhost:3001/api/v1")).toHaveProperty("getHealth");
  });
});
