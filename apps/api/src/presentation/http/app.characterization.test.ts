import { describe, expect, it } from "vitest";
import { app } from "./app";

describe("HTTP health endpoint", () => {
  it("returns the current health payload", async () => {
    const response = await app.request("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it.each(["http://127.0.0.1:5173", "http://localhost:5173"])(
    "allows the configured web origin %s",
    async (origin) => {
      const response = await app.request("/api/v1/health", {
        headers: { Origin: origin },
      });

      expect(response.headers.get("access-control-allow-origin")).toBe(origin);
    },
  );

  it("does not emit an allow-origin header for an unconfigured origin", async () => {
    const response = await app.request("/api/v1/health", {
      headers: { Origin: "https://untrusted.example" },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("answers preflight requests for the configured origin", async () => {
    const response = await app.request("/api/v1/health", {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:5173",
        "Access-Control-Request-Method": "GET",
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:5173",
    );
    expect(response.headers.get("access-control-allow-methods")).toContain("GET");
  });
});
