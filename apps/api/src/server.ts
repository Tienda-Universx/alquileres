import { parseApiEnvironment } from "./config/env";
import { app } from "./presentation/http/app";

const environment = parseApiEnvironment(process.env);

Bun.serve({
  hostname: environment.host,
  port: environment.port,
  fetch: app.fetch,
});

console.info(
  `API listening on http://${environment.host}:${environment.port}/api/v1/health`,
);
