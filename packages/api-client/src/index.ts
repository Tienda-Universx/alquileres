import { healthResponseSchema, type HealthResponse } from "@alquileres/validations";

export function createApiClient(baseUrl: string) {
  const normalizedBaseUrl = baseUrl.replace(/\/$/, "");

  return {
    async getHealth(): Promise<HealthResponse> {
      const response = await fetch(`${normalizedBaseUrl}/health`);

      if (!response.ok) {
        throw new Error(`API health request failed with status ${response.status}`);
      }

      return healthResponseSchema.parse(await response.json());
    },
  };
}
