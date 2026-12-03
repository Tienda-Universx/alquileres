import { describe, expect, it } from "vitest";
import { createApiClient } from "./index";

describe("createApiClient", () => {
  it("exposes the health endpoint operation", () => {
    expect(createApiClient("https://api.example.test/api/v1")).toHaveProperty("getHealth");
  });
});
