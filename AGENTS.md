# AGENTS.md — Repository-wide engineering instructions

These instructions are mandatory for all human contributors, AI agents, coding assistants, and automation working in this repository. The checked-in code is the source of truth: planned capabilities must never be described as implemented or production-ready without evidence.

## 1. Project purpose and priorities

Alquileres is an open-source, multi-tenant rental-management SaaS. Its intended scope includes property listings, owner and tenant profiles, organizations, leases, payments, account statements, documents, claims, receipts, notifications, and auditability.

The repository is in an early bootstrap stage. Do not infer implementation from the product vision or roadmap.

Engineering priorities:

1. Security, privacy, and strict tenant isolation.
2. Financial correctness and immutable history.
3. Clear domain boundaries and maintainability.
4. Reliable verification and operational safety.
5. Accessible, usable product experiences.

## 2. Mandatory technology stack

Do not replace these technologies without a documented technical justification and maintainer approval:

- Runtime/package manager: Bun.
- Language: TypeScript, strict mode.
- Frontend: React + Vite.
- Styling: Tailwind CSS 4.
- UI: shadcn/ui + Radix UI.
- Validation: Zod.
- Backend: Hono.
- Database: PostgreSQL.
- ORM: Drizzle ORM.
- Authentication: Better Auth.
- Authorization: Better Auth RBAC plus domain-level policies.
- Unit/integration testing: Vitest.
- E2E: Playwright + https://github.com/e2e-inc/e2e.
- Infrastructure: Cloudflare; file storage: Cloudflare R2.
- API: REST under /api/v1/ with OpenAPI documentation.
- Future mobile app: Expo + React Native.

Use maintained, compatible versions and pin them through Bun manifests and lockfile when introduced.

## 3. Clean Architecture and module boundaries

Apply Clean Architecture, SOLID, modular design, and dependency inversion.

- **Domain:** framework-independent entities, value objects, invariants, domain services, and events.
- **Application:** use cases, ports, orchestration, authorization requirements, and transaction boundaries.
- **Infrastructure:** PostgreSQL/Drizzle, Better Auth, Cloudflare, and external-provider adapters.
- **Presentation:** Hono handlers and React UI.

Dependencies point inward. Domain code must not import Hono, React, Drizzle, Better Auth, Cloudflare SDKs, or other infrastructure. Keep web and API as independent applications; communicate through the versioned API. Shared packages contain framework-neutral contracts, schemas, and utilities only.

Give each module one clear responsibility and explicit public interface. Avoid circular dependencies, cross-module persistence access, god services, and business rules in UI components or ORM hooks.

## 4. Monorepo and Bun Workspaces

Use the target layout:

```text
apps/
  web/
  api/
  mobile/
packages/
  database/
  shared/
  validations/
  api-client/
  config/
docs/
tests/
```

- Manage workspaces with Bun; do not introduce npm, pnpm, or Yarn as competing package managers.
- Each package must have a clear purpose, name, scripts, and explicit exports.
- Import internal packages through declared workspace dependencies and package exports, not fragile cross-package relative paths.
- Centralize compatible dependency versions where practical.
- Commit the Bun lockfile when dependencies change.
- Never commit node_modules, build output, local databases, or secrets.
- Do not create empty placeholder packages just to populate the planned tree.

## 5. TypeScript and code quality

- Enable and preserve strict mode, including strict null checking.
- Avoid any. Use unknown at untrusted boundaries and narrow explicitly.
- Do not silence errors with broad casts, @ts-ignore, or unsafe non-null assertions. Any exceptional use must be narrow and explained.
- Model domain concepts explicitly; use value objects where they protect invariants.
- Prefer immutable data, cohesive functions, explicit error handling, and visible side effects.
- Do not swallow exceptions or expose internal error details to clients.
- Keep compiler, lint, and formatting configuration consistent.
- Remove dead code and unused exports; do not leave speculative abstractions.

## 6. Naming conventions

- Files/directories: kebab-case by default, except framework-required conventions.
- Variables/functions: camelCase.
- Types, interfaces, classes, React components: PascalCase.
- UPPER_SNAKE_CASE only for true module-level constants.
- Database tables/columns: snake_case.
- REST paths: lowercase plural resource nouns; use kebab-case for multiword paths.
- Tests: colocated *.test.ts(x) or *.spec.ts(x) consistently; E2E specs in the designated E2E area.
- Prefer precise domain language over vague names and unnecessary abbreviations.

## 7. Zod validation

Validate all untrusted inputs at boundaries: HTTP params/query/body/headers, environment variables, webhooks, imported files, and external provider responses.

- Keep genuinely shared schemas in packages/validations.
- Infer types from schemas where practical.
- Separate structural validation from domain business rules.
- Reject invalid security-sensitive values; avoid silent coercion.
- Never trust client-provided organization IDs, ownership claims, role names, prices, currency, or authorization decisions.
- Return stable, safe validation errors without leaking internals.

## 8. Better Auth, sessions, and RBAC

Use Better Auth as the authentication foundation; do not implement custom password or session cryptography. Configure secure cookies, trusted origins, session lifecycle, and production transport security deliberately.

Authentication establishes identity; authorization decides whether the caller may act on a specific resource in an organization. Use Better Auth RBAC for role capabilities and domain policies for membership, ownership, and business constraints. Default to deny and grant least privilege. A client-supplied role is never proof of authority. Backend authorization is mandatory for every protected operation; frontend guards are UX only.

Test allowed and denied paths, role changes, revoked memberships, stale sessions, and resource ownership.

## 9. Multi-tenancy and IDOR prevention

Tenant isolation is a security invariant and a release blocker.

- A user may belong to multiple organizations and have different roles in each.
- Owner and tenant personas may coexist for one person.
- Resolve organization context from trusted authenticated membership and verify it on every use case.
- Scope every organization-owned read, write, update, delete, export, background job, cache entry, and file operation.
- Never fetch a tenant-owned resource by ID alone and assume access. Include tenant scope and enforce resource-level policy.
- Treat every client-provided identifier as untrusted; prevent IDOR even when IDs are hard to guess.
- Ensure joins, aggregates, search, pagination, queues, and object-storage keys preserve tenant boundaries.
- Consider PostgreSQL Row-Level Security and transaction-scoped tenant context as defense in depth; do not rely on ORM conventions alone.
- Revalidate organization context in background jobs.
- Avoid leaking another tenant's resource existence through errors.
- Add negative tests proving cross-organization reads and mutations are denied.

Stop and report any suspected cross-tenant vulnerability. Never weaken isolation to make a test pass.

## 10. Security and privacy

- Make security decisions on the server and apply least privilege to users, services, DB roles, API tokens, and Cloudflare credentials.
- Validate/normalize inputs and use parameterized database operations.
- Address CSRF, XSS, injection, SSRF, open redirects, mass assignment, unsafe uploads, and other applicable threats.
- Apply request-size limits, rate limits, safe CORS, and security headers at appropriate boundaries.
- Never log passwords, tokens, session cookies, secrets, full payment credentials, or unnecessary personal/document contents.
- Minimize personal data. Restrict document access and use short-lived authorized download URLs where appropriate.
- Validate file type, size, ownership, and permissions before serving or accepting files.
- Do not add telemetry or external providers that disclose personal data without a documented purpose and review.
- Never commit secrets, production data, private keys, credentials, or real user documents.
- Treat dependency vulnerabilities seriously; document any accepted risk.

## 11. Audit trail

Relevant business mutations must create auditable records containing actor identity (user/service), trusted timestamp, organization context, action, affected entity type/ID, and useful correlation/outcome metadata.

Audit records are append-only in normal application workflows and protected from ordinary user alteration/deletion. Do not duplicate sensitive payloads unnecessarily. Make audit writes atomic with business transactions when required. Document retention, access, and export policies before implementation.

## 12. Financial domain and immutable ledger

Financial correctness is non-negotiable.

- Persist monetary values using exact PostgreSQL NUMERIC/decimal representations. Never use JavaScript binary floating-point number for money calculations or storage.
- Use decimal arithmetic for calculations.
- Every amount has an explicit ISO 4217 currency code. Initially support UYU and USD.
- Never silently mix, aggregate, compare, or convert different currencies.
- Define and test currency precision and rounding rules.
- Posted ledger entries are immutable: never update or delete historical posted movements.
- Correct mistakes with linked compensating/reversal entries that preserve history.
- Use database transactions for related ledger, balance, and audit writes.
- Design idempotency, concurrency control, and uniqueness constraints to prevent duplicate postings and race-condition corruption.
- Derive balances from ledger entries or rigorously maintained transactional projections; an independently editable balance is never the source of truth.
- If currency conversion is added, record rate, source, effective date, and conversion policy.
- Do not invent fees, accounting rules, or legal behavior; raise unclear requirements for maintainer review.
- Test precision, rounding, reversals, idempotency, concurrency, rollback, and tenant isolation.

## 13. REST API and OpenAPI

- Place all public endpoints under /api/v1/.
- Use resource-oriented REST, correct HTTP methods/status codes, consistent errors, and documented pagination/filtering.
- Validate path/query/header/body inputs with Zod.
- Maintain an OpenAPI specification consistent with actual routes and schemas.
- Never document a nonexistent endpoint as available.
- Keep transport DTOs separate from domain entities.
- Apply authentication, backend authorization, tenant scoping, rate limits, and audit requirements at the API boundary.
- Do not leak stack traces, database details, or cross-tenant resource existence.
- Treat breaking changes as API versioning decisions; document compatibility and deprecation.

## 14. Cloudflare and R2

Keep Cloudflare-specific code behind infrastructure adapters and application ports. Use least-privilege bindings/credentials per environment. Never expose R2 credentials or privileged bindings to browsers.

Authorize tenant and resource access before upload, download, listing, or deletion. Validate file constraints and use safe object-key design. Document deployment, migrations, backups, observability, recovery, and rollback before production use. Do not deploy, destroy, or alter production resources without explicit task authorization and an impact assessment.

## 15. Environment configuration and secrets

Validate process configuration at startup with Zod. Maintain .env.example with variable names and safe placeholders only. Keep local .env files untracked. Never hardcode or commit credentials, tokens, private keys, production DB URLs, or real identifiers. Document each variable, consumer, and whether it is required. Separate server-only values from browser-exposed values; public variables must contain no secrets. Fail fast with safe errors and never print secret values.

## 16. Testing and verification

Use Vitest for unit/integration testing and Playwright plus E2E Inc. for end-to-end workflows as the tooling is introduced.

Coverage must include domain invariants, use cases, validation, auth allow/deny paths, membership changes, IDOR/cross-tenant denial, audit attribution, financial precision/reversals/rollback/idempotency/concurrency, API/OpenAPI consistency, and critical browser workflows/accessibility.

Before integration, run checks relevant to the change: formatting, lint, TypeScript type checks, unit/integration tests, and affected E2E tests. Use disposable/test databases for migration verification.

**Never invent or infer test results.** Report exact commands run and actual outcomes. Explicitly list checks not run and why. If tooling is absent or a command cannot run, state that. Inspection alone is not a passing test.

## 17. Dependencies and supply chain

Do not add dependencies unnecessarily. Confirm a dependency is required, maintained, compatible with Bun/runtime, and appropriately licensed. Prefer small, established packages; avoid duplicate libraries. Pin and lock changes with Bun. Review install scripts, transitive dependencies, advisories, and licenses. Documentation-only tasks must not install packages or alter lockfiles.

## 18. Git, branches, commits, and pull requests

- Never commit directly to main.
- Use focused branches with conventional prefixes: feat/, fix/, docs/, chore/, refactor/, test/.
- Use descriptive Conventional Commit messages (for example: docs: define architecture and agent guidance).
- Do not rewrite shared history or force-push unless explicitly authorized and coordinated.
- Keep commits focused; exclude unrelated formatting, generated files, secrets, and drive-by refactors.
- PRs must describe purpose, scope, risks/security impact, verification evidence, and documentation impact.
- Preserve existing license and copyright notices.
- Review the diff and confirm only intended files changed before committing.
- Never claim a branch, commit, push, PR, or merge exists until remote state is verified.

## 19. Mandatory pre-integration checklist

Before requesting review or integration, confirm:

1. Scope matches the task; unrelated files are untouched.
2. Architecture boundaries and package ownership are preserved.
3. All untrusted inputs are validated.
4. Backend authorization and tenant isolation are enforced.
5. Audit and financial invariants remain intact where applicable.
6. Tests cover success, failure, and security-denial cases.
7. TypeScript, lint, formatting, and relevant tests actually ran.
8. OpenAPI and docs match the real implementation.
9. No secrets, personal data, or unnecessary dependencies were introduced.
10. Diff and commit message are focused and clear.
11. Unrun checks, limitations, migration risks, and follow-ups are reported.

## 20. Architecture Decision Records

Record material architecture decisions in docs/architecture/decisions/ using sequential identifiers (for example, 0001-use-bun-workspaces.md). Each ADR includes title, status, date, owners where known, context/problem, decision/constraints, alternatives and rejection reasons, consequences/trade-offs, security/operational impact, and related references.

Do not create ADRs for trivial details. Update or supersede existing ADRs rather than silently contradicting them.

## 21. Documentation and communication

Keep README, AGENTS, API docs, and architecture docs consistent with repository reality. Label capabilities as planned, in progress, or implemented. Use precise technical English in repository docs. Explain important security, data-model, and operational decisions. Report blockers and uncertainty early; never hide incomplete work behind placeholders or false completion claims.
