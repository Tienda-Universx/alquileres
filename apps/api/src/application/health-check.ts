export interface HealthStatus {
  readonly status: "ok";
}

export function checkHealth(): HealthStatus {
  return { status: "ok" };
}
