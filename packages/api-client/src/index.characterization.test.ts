import { afterEach, describe, expect, it, vi } from "vitest";
import { createApiClient } from "./index";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API client health request characterization", () => {
  it("removes one trailing slash and requests the health path using fetch defaults", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: "ok" }), {
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await createApiClient("https://api.example.test/api/v1/").getHealth();

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith("https://api.example.test/api/v1/health");
  });

  it("returns the parsed health response for a successful HTTP response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ status: "ok" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(createApiClient("https://api.example.test/api/v1").getHealth()).resolves.toEqual({
      status: "ok",
    });
  });

  it("throws the current status-based error for a non-successful HTTP response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("unavailable", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(createApiClient("https://api.example.test/api/v1").getHealth()).rejects.toThrow(
      "API health request failed with status 503",
    );
  });

  it("propagates JSON parsing errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("not-json")));

    await expect(createApiClient("https://api.example.test/api/v1").getHealth()).rejects.toThrow(
      SyntaxError,
    );
  });

  it("propagates Zod validation errors for an invalid health payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ status: "degraded" }), {
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(
      createApiClient("https://api.example.test/api/v1").getHealth(),
    ).rejects.toMatchObject({
      name: "ZodError",
    });
  });

  it("propagates transport errors from fetch", async () => {
    const networkError = new TypeError("Failed to fetch");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(networkError));

    await expect(createApiClient("https://api.example.test/api/v1").getHealth()).rejects.toBe(
      networkError,
    );
  });
});
