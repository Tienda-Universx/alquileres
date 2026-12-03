import { cors } from "hono/cors";
import { Hono } from "hono";
import { checkHealth } from "../../application/health-check";

export const app = new Hono().basePath("/api/v1");

app.use(
  "*",
  cors({
    origin: ["http://127.0.0.1:5173", "http://localhost:5173"],
    allowMethods: ["GET", "OPTIONS"],
  }),
);

app.get("/health", (context) => context.json(checkHealth()));
