# Alquileres

**Alquileres** is an open-source rental-management SaaS. This repository is bootstrapped as a Bun workspace monorepo.

> **Status: foundation scaffold.** The web and API applications have minimal startup and health-check skeletons. Rental workflows, authentication, payments, database connectivity, and production deployment are not implemented.

## Stack

Bun workspaces, TypeScript strict, React + Vite, Tailwind CSS 4, Hono, Zod, Drizzle ORM, Vitest, Playwright, and Biome. Cloudflare Workers and R2 are future targets, not provisioned resources.

## Structure

- `apps/web`: React + Vite frontend.
- `apps/api`: Hono API with domain/application/infrastructure/presentation boundaries.
- `packages/database`: Drizzle ORM foundation; no connection strategy selected.
- `packages/shared`, `validations`, `api-client`, `config`: shared contracts and tooling.
- `docs/architecture`: architecture overview and ADRs.
- `tests`: browser smoke tests.
- `.devcontainer`, `.github/workflows`: Codespaces and CI.

The future `apps/mobile` workspace is intentionally not created.

## Getting started

Requires Bun 1.4.5 or newer.

```sh
bun install
cp .env.example .env
bun run dev
```

In a second terminal run `bun run dev:api`.

### Environment variables

- `NODE_ENV`: API runtime mode; supported values are `development`, `test`, and `production`. The API server requires it explicitly. The local `.env.example` sets it to `development`, and the dedicated development entrypoint defaults it to `development` only when it is unset.
- `API_HOST` and `API_PORT`: server-only API bind settings. Local defaults are `127.0.0.1` and `3001`; both must be explicit in production.
- `WEB_PORT`: Vite development server port; defaults to `5173`.
- `VITE_API_BASE_URL`: public browser configuration embedded in the web build. It defaults to `http://127.0.0.1:3001/api/v1` outside production and must be set explicitly for production builds. Never put secrets in `VITE_` variables.

The API validates its environment before starting and fails closed if `NODE_ENV` is missing or unsupported. Vite loads mode-specific `.env` files with `loadEnv`; values already present in the process environment take precedence. Invalid values stop startup/build with variable-specific errors that do not print the supplied values. CI builds without a public API URL are compile-only and write to `dist-ci`, separate from the deployable `dist` output. A production build requires an explicit valid `VITE_API_BASE_URL`; a production browser runtime also fails fast if it is missing.

### Scripts

- `dev` / `dev:api`: Start web / API.
- `build`: Build web and API.
- `typecheck`: Type-check all workspaces.
- `lint` / `format:check`: Biome lint / format verification.
- `format`: Apply Biome formatting.
- `test` / `test:e2e`: Unit and browser tests.
- `verify`: Formatting, lint, typecheck, and unit tests.

## Architecture and Cloudflare

See [architecture overview](./docs/architecture/README.md), [ADR 0001](./docs/architecture/decisions/0001-bun-workspaces-and-layered-api.md), and [ADR 0002](./docs/architecture/decisions/0002-cloudflare-runtime-portability-and-postgres-spike.md).

Hono uses standard Fetch APIs; Bun server startup is isolated. This creates a portability seam for a future Workers entrypoint, but does not itself prove Workers compatibility. Validate bindings, runtime APIs, and database adapters in Workers before adoption.

Drizzle ORM is pinned, but no PostgreSQL driver, connection pool, schema, migrations, or `DATABASE_URL` is configured. A measured Bun/Workers compatibility spike must precede the connection decision.

## License

GNU Affero General Public License v3.0. See [LICENSE](./LICENSE).
