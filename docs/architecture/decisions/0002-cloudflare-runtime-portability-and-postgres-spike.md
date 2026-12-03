# ADR 0002: Cloudflare portability and PostgreSQL connectivity spike

- **Status:** Accepted (connection strategy deferred)
- **Date:** 2026-12-03
- **Owners:** Project maintainers

## Context

The API must run locally under Bun and remain portable to Cloudflare Workers. Drizzle is required, but PostgreSQL drivers differ in protocol support, pooling, runtime APIs, and deployment constraints. A Bun-only TCP connection does not prove Workers compatibility.

## Decision

Keep Hono handlers on standard Fetch APIs and isolate Bun startup. Do not add a PostgreSQL driver, connection pool, URL, schema, or migrations until a technical spike validates both target environments.

The spike must compare Bun local development, Workers/Hyperdrive compatibility, transaction semantics, pooling, prepared statements, TLS, Drizzle adapter support, migrations, observability, cost, failure behavior, and tenant-context handling.

## Alternatives

A universal Bun TCP strategy was rejected because Workers compatibility is unproven. Selecting an HTTP driver now was rejected because it prematurely constrains transactions. A local-only adapter with an undocumented production swap was rejected because semantics may differ.

## Consequences

Drizzle ORM is included without a connection implementation. Database features and integration tests remain deferred. A follow-up ADR must record measured results before persistence is implemented.

## Security and operations

The spike must validate TLS, least privilege, pool limits, transaction-scoped tenant context, and safe failure handling. No Cloudflare resources are created.

## References

- https://hono.dev/docs/getting-started/cloudflare-workers
- https://developers.cloudflare.com/hyperdrive/
- https://orm.drizzle.team/docs/overview
