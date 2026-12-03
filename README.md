# Alquileres

**Alquileres** is an open-source SaaS project for managing residential and commercial rental relationships. Its vision is to connect property owners, tenants, and property-management organizations through a secure, auditable, multi-tenant platform.

> **Status: early bootstrap.** This repository currently contains initial scaffolding and the AGPL-3.0 license. The product capabilities and architecture described here are planned requirements, not claims of implemented or production-ready functionality.

## Vision and product scope

The long-term product will let people and organizations manage the rental lifecycle. Planned capabilities include:

- Owner and tenant profiles, with one person able to hold both roles.
- Property listings, media, availability, and property administration.
- Rental applications and lease/contract lifecycle management.
- Payment records, account statements, balances, receipts, and reconciliation.
- Secure document management.
- Claims, assignment, status tracking, and communication.
- Notifications and activity history.
- Multiple independent owners, organizations, and tenants.

**None of these workflows should be considered available until implemented, tested, and documented as such.**

## Technology stack

| Area | Required technology |
| --- | --- |
| Runtime / package manager | Bun |
| Language | TypeScript (strict mode) |
| Web | React + Vite |
| Styling / UI | Tailwind CSS 4, shadcn/ui, Radix UI |
| API | Hono |
| Validation | Zod |
| Database / ORM | PostgreSQL, Drizzle ORM |
| Authentication / authorization | Better Auth, RBAC, domain policies |
| Unit and integration tests | Vitest |
| Browser E2E | Playwright + [E2E Inc.](https://github.com/e2e-inc/e2e) |
| Infrastructure / object storage | Cloudflare / Cloudflare R2 |
| Future mobile client | Expo + React Native |

This is the required target stack. Introduce dependencies and versions deliberately as implementation begins.

## Architecture

The target architecture follows **Clean Architecture**, SOLID principles, modular boundaries, and dependency inversion:

- **Domain:** framework-independent entities, value objects, invariants, domain services, and events.
- **Application:** use cases, ports, orchestration, and transaction boundaries.
- **Infrastructure:** PostgreSQL/Drizzle, Better Auth, Cloudflare R2, and external-service adapters.
- **Presentation:** Hono HTTP handlers and React UI.

Dependencies point inward. Domain code must not depend on frameworks, ORM, providers, or infrastructure. The web and API applications remain independent and communicate through the versioned API contract.

### Target monorepo structure

Directories below describe the intended layout and will be introduced as packages are implemented.

```text
apps/
  web/                 # React + Vite
  api/                 # Hono REST API
  mobile/              # Future Expo + React Native
packages/
  database/            # Drizzle schema, migrations, adapters
  shared/              # Framework-neutral types and utilities
  validations/         # Shared Zod schemas
  api-client/          # Typed REST client
  config/              # Shared tooling configuration
docs/                  # Architecture and operational documentation
tests/                 # Cross-package and E2E tests
```

Bun Workspaces will manage the monorepo. Package boundaries and public exports must remain explicit.

## Multi-tenancy and access control

Strict organization isolation is a core requirement:

- A user may participate in multiple organizations and have different roles in each.
- Owner and tenant profiles may coexist for one person.
- Every organization-scoped operation must verify membership and resource access on the server.
- Organization context must come from trusted authenticated context and be validated, never trusted solely from client-supplied IDs.
- Queries, mutations, background jobs, exports, caches, and file operations must be tenant-scoped.
- Prevent IDOR and cross-tenant information leaks.
- Default to deny and enforce least privilege.

Better Auth is the required authentication foundation. Better Auth RBAC will be supplemented by domain authorization policies for organization membership, ownership, and business rules. Authentication alone does not grant access to an organization or resource. Frontend guards are not security controls.

## Auditability

The planned audit trail records the actor, timestamp, organization context, action, and affected entity for relevant operations. Audit records must be append-only for normal application workflows, access-controlled, and designed to avoid unnecessary sensitive-data duplication. Audit writes must be transactionally consistent where required.

## Financial ledger and currencies

Financial workflows are planned around an immutable ledger:

- Posted entries are never edited or deleted; corrections use linked compensating/reversal entries.
- Use exact decimal/numeric representations, never binary floating-point arithmetic for money.
- Every amount carries an explicit currency.
- Initial supported currencies: **UYU** (Uruguayan peso) and **USD** (United States dollar).
- Never silently aggregate or convert different currencies.
- Financial writes must be transactional, idempotent where appropriate, and safe under concurrency.
- Exchange-rate provenance and conversion rules must be explicit if conversion is introduced.

No ledger or payment functionality is currently available.

## REST API

The planned REST API is versioned under `/api/v1/`, validated with Zod, and documented through OpenAPI. It will serve the web app, future mobile app, and authorized integrations. Authentication, authorization, tenant scoping, consistent errors, and audit requirements apply at the API boundary. No API routes are currently available.

## Cloud infrastructure

Cloudflare is the target infrastructure platform; Cloudflare R2 is the required object-storage service for files and documents. Provider-specific code must remain behind infrastructure adapters. Deployment, environment bindings, observability, backups, and recovery procedures will be documented before production use. No Cloudflare resources or deployments are provisioned by this repository at this stage.

## Prerequisites

The intended development environment will require:

- [Bun](https://bun.sh/) (the repository will pin a version when the workspace is bootstrapped).
- Git.
- PostgreSQL for local integration work once database packages exist.
- Cloudflare credentials only for tasks that explicitly require Cloudflare services.

Currently there are no workspace manifests, application packages, database migrations, scripts, or environment-variable schema.

## Development with Bun

The following is the intended workflow after workspace bootstrap. **These commands are not yet executable in the current repository**:

```bash
git clone https://github.com/Tienda-Universx/alquileres.git
cd alquileres
bun install       # after package.json and bun.lock are committed
bun run dev       # after application scripts are implemented
bun run typecheck # after quality scripts are configured
bun run test      # after test tooling is configured
```

Do not add placeholder scripts or claim these commands work before their implementation.

## Environment configuration

No application environment variables are defined yet. When introduced:

- Provide a documented `.env.example` with safe placeholders only.
- Validate configuration at startup with Zod.
- Keep secrets in untracked local files or approved secret managers.
- Never commit credentials, tokens, private keys, production connection strings, or personal data.
- Clearly document each variable, its consumer, and whether it is required.
- Never expose server secrets through browser-visible variables.

## Testing and quality

The target strategy uses Vitest for unit/integration tests and Playwright plus E2E Inc. for browser workflows. Required coverage includes authorization allow/deny cases, tenant isolation and IDOR attempts, financial precision and reversals, transaction consistency, and critical user journeys. TypeScript strict checks, linting, formatting, and OpenAPI consistency checks will be added with the tooling.

No test suite or test command is configured at this stage. Report only checks that were actually run.

## Roadmap

1. Repository bootstrap: workspace conventions, architecture docs, quality tooling, CI foundations.
2. Platform foundations: shared config, database package, migrations, API and web skeletons.
3. Identity and tenancy: Better Auth, organization membership, contextual roles, authorization policies.
4. Rental lifecycle: properties, applications, leases, and secure documents.
5. Financial domain: immutable ledger, UYU/USD, payments, statements, receipts.
6. Operations: claims, notifications, audit views, operational tooling.
7. Production readiness: security review, observability, backups, accessibility, Cloudflare deployment.
8. Mobile: Expo client using the same versioned API.

Roadmap items are plans, not delivered features.

## Contributing

Alquileres is intended to be developed in the open. Contributors should read [AGENTS.md](./AGENTS.md), use focused branches and descriptive commits, add tests for behavior changes, update relevant documentation, and avoid committing secrets or personal data. Pull requests should explain motivation, scope, security impact, and verification performed. Never claim checks passed unless they were run.

## License

Licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See [LICENSE](./LICENSE) for the complete license text.
