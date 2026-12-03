import { app } from "./presentation/http/app";

const host = process.env.API_HOST ?? "127.0.0.1";
const port = Number(process.env.API_PORT ?? 3001);

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error("API_PORT must be a valid TCP port");
}

Bun.serve({ hostname: host, port, fetch: app.fetch });
console.info(`API listening on http://${host}:${port}/api/v1/health`);
