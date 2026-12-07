import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { tenantRecords } from "./db/schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required");
}

const ownerPool = new Pool({ connectionString, max: 2 });
const appPool = new Pool({
  connectionString: connectionString.replace(
    /postgres:\/\/[^:]+:[^@]+@/,
    "postgres://fase0_app:fase0_app@",
  ),
  max: 1,
});
const db = drizzle(ownerPool, { schema: { tenantRecords } });

const tenantA = "11111111-1111-4111-8111-111111111111";
const tenantB = "22222222-2222-4222-8222-222222222222";

beforeAll(async () => {
  await ownerPool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fase0_app') THEN
        CREATE ROLE fase0_app LOGIN PASSWORD 'fase0_app' NOSUPERUSER NOBYPASSRLS;
      END IF;
    END
    $$;
  `);
  await ownerPool.query(
    "ALTER ROLE fase0_app WITH LOGIN PASSWORD 'fase0_app' NOSUPERUSER NOBYPASSRLS",
  );
  await ownerPool.query("GRANT USAGE ON SCHEMA public TO fase0_app");
  await ownerPool.query(
    "GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tenant_records TO fase0_app",
  );
  await ownerPool.query("DELETE FROM tenant_records");
  await db.insert(tenantRecords).values([
    {
      tenantId: tenantA,
      label: "tenant-a-seed",
      amount: "10.25",
      payload: { source: "postgres-spike" },
      tags: ["a", "seed"],
    },
    {
      tenantId: tenantB,
      label: "tenant-b-seed",
      amount: "20.50",
      payload: { source: "postgres-spike" },
      tags: ["b", "seed"],
    },
  ]);
});

afterAll(async () => {
  await Promise.all([appPool.end(), ownerPool.end()]);
});

describe("pg + Bun + Drizzle + PostgreSQL", () => {
  test("connects and reports the actual PostgreSQL server version", async () => {
    const result = await ownerPool.query<{ server_version: string }>(
      "SELECT current_setting('server_version') AS server_version",
    );
    expect(result.rows[0]?.server_version).toMatch(/^17\./);
  });

  test("supports named prepared statements and PostgreSQL parameter types", async () => {
    const client = await ownerPool.connect();
    try {
      const query = {
        name: "fase0_pg_types_probe",
        text: "SELECT $1::numeric(12,2) AS amount, $2::jsonb AS payload, $3::text[] AS labels, $4::timestamptz AS instant",
      };
      const values = [
        "123.45",
        JSON.stringify({ source: "prepared-statement" }),
        ["alpha", "beta"],
        new Date("2026-01-02T03:04:05.000Z"),
      ];
      const first = await client.query({ ...query, values });
      const second = await client.query({ ...query, values: ["9.99", values[1], values[2], values[3]] });

      expect(first.rows[0]?.amount).toBe("123.45");
      expect(first.rows[0]?.payload).toEqual({ source: "prepared-statement" });
      expect(first.rows[0]?.labels).toEqual(["alpha", "beta"]);
      expect(first.rows[0]?.instant.toISOString()).toBe("2026-01-02T03:04:05.000Z");
      expect(second.rows[0]?.amount).toBe("9.99");
    } finally {
      client.release();
    }
  });

  test("executes Drizzle insert/select and preserves numeric precision", async () => {
    const inserted = await db
      .insert(tenantRecords)
      .values({
        tenantId: tenantA,
        label: "drizzle-roundtrip",
        amount: "99999999.99",
        payload: { source: "drizzle" },
        tags: ["typed", "roundtrip"],
      })
      .returning();

    const selected = await db
      .select()
      .from(tenantRecords)
      .where(eq(tenantRecords.id, inserted[0]!.id));

    expect(selected[0]?.amount).toBe("99999999.99");
    expect(selected[0]?.payload).toEqual({ source: "drizzle" });
    expect(selected[0]?.tags).toEqual(["typed", "roundtrip"]);
  });

  test("rolls back a transaction without leaving rows behind", async () => {
    const client = await ownerPool.connect();
    const marker = "rollback-must-not-persist";
    try {
      await client.query("BEGIN");
      await client.query(
        "INSERT INTO tenant_records (tenant_id, label, amount, payload, tags) VALUES ($1, $2, $3, $4::jsonb, $5)",
        [tenantA, marker, "1.00", JSON.stringify({ source: "rollback" }), ["rollback"]],
      );
      await client.query("ROLLBACK");
      const result = await ownerPool.query(
        "SELECT count(*)::int AS count FROM tenant_records WHERE label = $1",
        [marker],
      );
      expect(result.rows[0]?.count).toBe(0);
    } finally {
      client.release();
    }
  });

  test("enforces RLS and transaction-local tenant context on a reused connection", async () => {
    const role = await ownerPool.query<{
      rolsuper: boolean;
      rolbypassrls: boolean;
    }>(
      "SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = 'fase0_app'",
    );
    expect(role.rows[0]).toEqual({ rolsuper: false, rolbypassrls: false });

    const client = await appPool.connect();
    try {
      const backendPid = (await client.query("SELECT pg_backend_pid() AS pid")).rows[0]?.pid;

      await client.query("BEGIN");
      await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantA]);
      const visibleA = await client.query(
        "SELECT label FROM tenant_records ORDER BY label",
      );
      expect(visibleA.rows.map((row) => row.label)).toContain("tenant-a-seed");
      expect(visibleA.rows.map((row) => row.label)).not.toContain("tenant-b-seed");

      const crossTenantUpdate = await client.query(
        "UPDATE tenant_records SET label = $1 WHERE tenant_id = $2 RETURNING label",
        ["tenant-b-tampered-by-a", tenantB],
      );
      expect(crossTenantUpdate.rowCount).toBe(0);

      const ownTenantUpdate = await client.query(
        "UPDATE tenant_records SET label = $1 WHERE tenant_id = $2 AND label = $3 RETURNING label",
        ["tenant-a-updated", tenantA, "tenant-a-seed"],
      );
      expect(ownTenantUpdate.rowCount).toBe(1);
      expect(ownTenantUpdate.rows[0]?.label).toBe("tenant-a-updated");

      await expect(
        client.query(
          "INSERT INTO tenant_records (tenant_id, label, amount, payload, tags) VALUES ($1, $2, $3, $4::jsonb, $5)",
          [tenantB, "cross-tenant-write", "1.00", JSON.stringify({}), []],
        ),
      ).rejects.toMatchObject({ code: "42501" });
      await client.query("ROLLBACK");

      const protectedTenantB = await ownerPool.query(
        "SELECT label FROM tenant_records WHERE tenant_id = $1",
        [tenantB],
      );
      expect(protectedTenantB.rows.map((row) => row.label)).toEqual(["tenant-b-seed"]);

      await client.query("BEGIN");
      const contextAfterRollback = await client.query(
        "SELECT current_setting('app.tenant_id', true) AS tenant_id",
      );
      expect([null, ""]).toContain(contextAfterRollback.rows[0]?.tenant_id ?? null);

      const withoutContext = await client.query(
        "SELECT label FROM tenant_records ORDER BY label",
      );
      expect(withoutContext.rows).toHaveLength(0);

      const updateWithoutContext = await client.query(
        "UPDATE tenant_records SET label = 'no-context-write' RETURNING label",
      );
      expect(updateWithoutContext.rowCount).toBe(0);
      await client.query("COMMIT");

      await client.query("BEGIN");
      await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantB]);
      const visibleB = await client.query(
        "SELECT label FROM tenant_records ORDER BY label",
      );
      expect(visibleB.rows.map((row) => row.label)).toContain("tenant-b-seed");
      expect(visibleB.rows.map((row) => row.label)).not.toContain("tenant-a-seed");
      await client.query("COMMIT");

      const reusedPid = (await client.query("SELECT pg_backend_pid() AS pid")).rows[0]?.pid;
      expect(reusedPid).toBe(backendPid);
    } finally {
      client.release();
    }
  });
});
