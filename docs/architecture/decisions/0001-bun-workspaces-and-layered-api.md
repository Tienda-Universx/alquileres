# ADR 0001: Bun workspaces and layered API

- **Status:** Accepted
- **Date:** 2026-12-03
- **Owners:** Project maintainers

## Context

The repository needs independent web and API applications, shared contracts, and Clean Architecture boundaries. Bun is the required runtime and package manager.

## Decision

Use Bun workspaces with `apps/*` and `packages/*`. Split API into domain, application, infrastructure, and presentation. Hono uses standard Fetch APIs; Bun-specific startup remains separate. The web client consumes API through a browser-safe typed client.

## Alternatives

A combined full-stack app was rejected because clients must remain independently deployable. Other package managers were rejected because Bun is mandatory. Framework/ORM imports from domain were rejected because they invert dependency direction.

## Consequences

Package exports and workspace dependencies must remain explicit. Runtime-specific code is isolated, but Cloudflare compatibility still needs a Workers test. Health check is bootstrap infrastructure, not a rental feature.

## Security and operations

No secrets, tenant data, authentication, database credentials, or production resources are introduced.

## References

- https://bun.com/docs/install/workspaces
- ../README.md
