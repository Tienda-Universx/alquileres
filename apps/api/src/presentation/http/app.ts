import { Hono } from "hono";
import { checkHealth } from "../../application/health-check";

export const app = new Hono().basePath("/api/v1");
app.get("/health", (context) => context.json(checkHealth()));
