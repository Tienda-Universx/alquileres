import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { Pool } from "pg";
import { createAuth } from "./auth";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required");
}

const pool = new Pool({ connectionString, max: 4 });
const auth = createAuth(pool);

beforeAll(async () => {
  await pool.query("DELETE FROM verification");
  await pool.query("DELETE FROM session");
  await pool.query("DELETE FROM account");
  await pool.query("DELETE FROM \"user\"");
});

afterAll(async () => {
  await pool.end();
});

describe("Better Auth + Drizzle + PostgreSQL bajo Bun", () => {
  test("registra un usuario y recupera su sesión usando el adapter Drizzle", async () => {
    const email = `fase0-${crypto.randomUUID()}@example.test`;
    const signup = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Fase 0 Test",
          email,
          password: "Fase0-Only-Password-123!",
        }),
      }),
    );

    expect(signup.status).toBe(200);
    const signupBody = await signup.json();
    expect(signupBody.user.email).toBe(email);

    const setCookie = signup.headers.get("set-cookie");
    expect(setCookie).toBeTruthy();
    const session = await auth.handler(
      new Request("http://localhost:3000/api/auth/get-session", {
        headers: { cookie: setCookie!.split(";")[0]! },
      }),
    );

    expect(session.status).toBe(200);
    const sessionBody = await session.json();
    expect(sessionBody.user.email).toBe(email);
  });
});
