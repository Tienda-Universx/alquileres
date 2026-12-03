# Architecture

Alquileres follows Clean Architecture and dependency inversion.

```text
Presentation -> Application -> Domain
Infrastructure -> Application ports / Domain contracts
```

- Domain owns business language and invariants and is framework/ORM/provider independent.
- Application owns use cases, orchestration, and ports.
- Infrastructure implements ports using external systems.
- Presentation translates HTTP requests/responses and invokes application use cases.

Hono is a presentation adapter. Bun server startup is isolated in a runtime adapter; future Workers entrypoints can bind the same Fetch-compatible Hono app. The web app is independent and accesses server capabilities only through the browser-safe API client.

Drizzle is selected as ORM, but PostgreSQL connectivity is deferred. See ADR 0002.
