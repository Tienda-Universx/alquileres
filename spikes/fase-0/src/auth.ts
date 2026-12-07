import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { drizzle } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";
import * as schema from "./db/auth-schema";

export function createAuth(pool: Pool) {
  const db = drizzle(pool, { schema });

  return betterAuth({
    baseURL: "http://localhost:3000",
    secret: "fase0-only-secret-do-not-use-outside-tests-000000",
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    trustedOrigins: ["http://localhost:3000"],
  });
}
