import { app } from "./presentation/http/app";
import { parseApiEnv } from "./config/env";

const environment = parseApiEnv(process.env);

Bun.serve({
  hostname: environment.host,
  port: environment.port,
  fetch: app.fetch,
});

console.info(
  `API listening on http://${environment.host}:${environment.port}/api/v1/health`,
);
