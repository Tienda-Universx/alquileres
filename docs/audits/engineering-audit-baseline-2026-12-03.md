# Engineering audit: repository baseline

- **Audit date:** 2026-12-03
- **Audited branch:** `main`
- **Audited commit:** `10e264b294b79418024f77bc272477d8df2cbb90`
- **Repository tree:** 58 tracked files; recursive Git tree was not truncated.
- **Scope:** repository structure, source behavior, package manifests, test inventory, architecture documentation, and the post-merge GitHub Actions baseline.
- **Status:** baseline assessment only. No application code, dependencies, lockfiles, schema, or CI configuration were changed as part of this audit.

## 1. Executive summary

Alquileres is a small, cleanly bootstrapped monorepo, not yet an implemented rental-management application. Its currently executable product behavior is limited to:

1. a React page that displays bootstrap information and reports whether the API health endpoint responds;
2. a Hono API exposing `GET /api/v1/health`;
3. a small browser-safe API client and a Zod schema for the health response.

The repository has a passing CI baseline, strict TypeScript settings, a committed Bun lockfile, and useful architecture/security guidance. However, most of the target stack and all rental-domain capabilities remain planned rather than implemented. The current tests verify only bootstrap behavior and do not establish the security, persistence, financial, or domain invariants described in the architecture documents.

**Overall assessment:** good bootstrap hygiene; very low product and domain implementation maturity; very low behavioral test coverage outside the health-check path. The passing CI is valid evidence for the current scaffold, not evidence that the intended SaaS is production-ready.

## 2. Repository inventory

The audited recursive tree contains 58 tracked files. The main areas are:

- `.github/workflows/ci.yml`: one CI workflow.
- `apps/api`: Hono application, Bun server entrypoint, one application health-check use case/test, and placeholder domain/infrastructure READMEs.
- `apps/web`: React/Vite entrypoint, one page, CSS, one Vitest test, and Vite configuration.
- `packages/api-client`: browser-safe health client and one test.
- `packages/validations`: one Zod health-response schema and two tests.
- `packages/shared`: a generic `Result<T, E>` type and one type-level test.
- `packages/database`: Drizzle ORM dependency and a README; no driver, schema, migrations, connection factory, or tests.
- `packages/config`: an exported TypeScript config file, currently not consumed by workspace TypeScript projects.
- `docs/architecture`: architecture, authorization, database, domain, finance, and ADR documentation.
- `tests`: one Playwright browser smoke test.
- `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, `LICENSE`, and development-container files.

There is intentionally no `apps/mobile` workspace. The README identifies this as a future target.

## 3. Current implemented behavior

### 3.1 API

- `apps/api/src/server.ts` reads `API_HOST` and `API_PORT` from `process.env`, defaults to `127.0.0.1:3001`, validates the numeric TCP port range, and starts `Bun.serve`.
- `apps/api/src/presentation/http/app.ts` creates a Hono app with base path `/api/v1`.
- CORS is configured for the two local web origins (`127.0.0.1:5173` and `localhost:5173`) and allows GET/OPTIONS.
- The only registered route is `GET /api/v1/health`, which returns `{ "status": "ok" }`.
- `checkHealth()` is a pure function returning that fixed status.

No authentication, authorization, tenant context, persistence, domain use cases, rate limiting, security-header policy, OpenAPI route/specification, or business endpoints are implemented. These are absences in the current scaffold, not evidence of a defect in an already implemented rental workflow.

### 3.2 Web application

- `apps/web/src/main.tsx` mounts React in Strict Mode and fails fast if the root element is absent.
- `apps/web/src/ui/app.tsx` displays a bootstrap page and calls the API client's health operation on mount.
- The page transitions its status from checking to online/offline and prevents state updates after unmount.
- `VITE_API_BASE_URL` is used as a public browser configuration value, with a localhost fallback.
- No authentication, navigation, forms, property screens, or other rental workflows exist.

### 3.3 API client and validation

- `createApiClient(baseUrl)` removes one trailing slash and exposes `getHealth()`.
- The operation calls `/health`, throws for non-2xx responses, and validates JSON with `healthResponseSchema`.
- The schema accepts an object whose status is the literal `ok`.

The current client has no tested timeout, cancellation, retry, transport-error contract, or non-health endpoint behavior. These should be evaluated when the client grows, not added speculatively to the scaffold.

### 3.4 Shared and database packages

- `packages/shared` currently exports only the discriminated `Result<T, E>` type.
- `packages/database` declares `drizzle-orm` but intentionally contains no persistence implementation, consistent with ADR 0002's deferred Bun/Workers/PostgreSQL connectivity decision.
- No migrations, schema, PostgreSQL driver, pool, or database integration-test environment exists.

## 4. Test inventory and baseline

### 4.1 Committed test files

The six committed test files are:

- Vitest: `apps/api/src/application/health-check.test.ts` — 1 test.
- Vitest: `apps/web/src/ui/app.test.tsx` — 1 test.
- Vitest: `packages/api-client/src/index.test.ts` — 1 test.
- Vitest: `packages/shared/src/index.test.ts` — 1 test.
- Vitest: `packages/validations/src/index.test.ts` — 2 tests.
- Playwright: `tests/bootstrap.spec.ts` — 1 browser test.

**Verified total:** 5 Vitest workspace projects, 5 Vitest test files, 6 Vitest test cases, and 1 Playwright test file/case (6 files and 7 test cases across both tools).

The web unit test only checks that the API client object exposes `getHealth`; it does not render the React component. The API-client test similarly checks only the presence of the method. The shared-type test checks a successful `Result` shape. The validation tests cover one accepted and one rejected health status. The Playwright test verifies the bootstrap heading and successful API connectivity from the browser; this exercises the configured local CORS happy path indirectly, but does not test rejection of unapproved origins.

There are no committed tests for database, authorization, tenant isolation, IDOR denial, session lifecycle, environment validation, CORS rejection of unapproved origins, HTTP error mapping, API-client fetch behavior, accessibility workflows, financial arithmetic, ledger invariants, audit records, or migrations. Database and config packages do not currently declare a test script.

No coverage configuration or coverage threshold is present in the inspected repository tree or workspace manifests.

### 4.2 Verified post-merge CI baseline

GitHub Actions run **#119**, ID `47198003962`, executed on the audited commit `10e264b294b79418024f77bc272477d8df2cbb90` and completed successfully:

- `bun install --frozen-lockfile`: passed.
- `bun run format:check`: passed; Biome checked 52 files.
- `bun run lint`: passed; Biome checked 53 files.
- `bun run typecheck`: passed for shared, validations, API, API client, and web.
- `bun run test`: passed; 5 Vitest workspace projects, 5 Vitest files, and 6 Vitest test cases. The separate Playwright suite contains 1 test.
- `bun run build`: passed for web and API.
- `bunx playwright install --with-deps chromium`: passed.
- `bun run test:e2e`: passed; 1 browser test.

Links:

- [CI run #119](https://github.com/Tienda-Universx/alquileres/actions/runs/47198003962)
- [Audited commit](https://github.com/Tienda-Universx/alquileres/commit/10e264b294b79418024f77bc272477d8df2cbb90)

This is a remote CI baseline. No separate local execution is claimed in this report.

## 5. Engineering findings

Severity describes engineering priority for the current roadmap, not a claim that an unimplemented feature is exploitable.

### High priority before domain implementation

1. **No executable domain/application modules yet.** The API domain and infrastructure directories contain READMEs only. Architecture documents describe intended boundaries, but the code does not yet exercise them.
2. **No database integration foundation.** Drizzle is pinned, but PostgreSQL driver choice, connection lifecycle, schema, migrations, tenant transaction context, and integration test infrastructure remain deferred. Preserve ADR 0002 and complete its measured compatibility spike before persistence work.
3. **No authentication or authorization implementation.** Better Auth and RBAC are absent from dependencies and code. No session, organization membership, Party access, or backend policy exists.
4. **No tenant-isolation enforcement or tests.** There is no tenant-owned persistence yet, so cross-tenant security cannot be verified. When introduced, tenant scope must be enforced in application use cases and database constraints/RLS, with negative integration tests.
5. **No financial implementation or tests.** The immutable double-entry ledger is documented as a proposal, not code. Decimal precision, per-currency balancing, idempotency, reversals, concurrency, and rollback have no executable protection yet.
6. **No centralized environment schema validation.** `.env.example` is present and contains `NODE_ENV`, `API_HOST`, `API_PORT`, `WEB_PORT`, and `VITE_API_BASE_URL`. It explicitly omits `DATABASE_URL` until the PostgreSQL connectivity spike. The API startup reads `API_HOST` and `API_PORT` directly from `process.env` and validates only the numeric TCP port range; there is no centralized Zod environment contract.

### Medium priority

7. **CORS is hard-coded to local origins.** This is suitable only for the current local bootstrap. Environment-specific exact allowlists and tests are needed before staging/production.
8. **API-client tests are shallow.** Add characterization around URL normalization, successful response parsing, invalid payloads, non-2xx responses, and rejected fetches before changing the client.
9. **Web component behavior is not covered by unit tests.** The current Vitest test does not render `App`; the single E2E test covers only the initial happy path. Add focused characterization for checking/online/offline and unmount behavior before UI refactors.
10. **Playwright coverage is only a smoke test.** The workflow uses standard Playwright; the required E2E Inc integration is not present in the inspected package manifests, lockfile inventory, or test setup.
11. **No OpenAPI contract exists.** The API currently has only a health route; introduce an OpenAPI specification in lockstep with real versioned endpoints, not as a description of planned endpoints.
12. **The config package is currently unused.** Workspace tsconfigs extend the root `tsconfig.base.json`; `packages/config/tsconfig.base.json` is not consumed. Decide whether it is a real shared preset or remove it in a separately scoped change after checking intended ownership.
13. **No coverage reporting/thresholds.** Coverage is not meaningful for the full product yet, but should be introduced with domain modules and meaningful invariants rather than optimizing a percentage on the current trivial scaffold.

### CI observations

- CI has least-privilege `contents: read`, per-ref concurrency cancellation, frozen-lockfile installation, and separate quality/E2E jobs.
- E2E currently waits for all quality checks (`needs: quality`), installs dependencies again, and installs Chromium plus OS dependencies during each run.
- The successful run logs a GitHub Actions warning that `actions/checkout@v4` targets Node.js 20, which is deprecated and is being forced onto Node.js 24 by the runner.
- Playwright trace retention is configured on failure, but the workflow does not upload traces/reports as artifacts, reducing post-failure diagnosability.
- The current workflow does not publish coverage or test reports as artifacts.

Do not optimize CI by removing checks, skipping tests, weakening assertions, or reducing browser coverage. Candidate improvements to measure in a dedicated CI change are: update deprecated action versions after compatibility verification; cache the Playwright browser installation using a key tied to OS and Playwright version; upload Playwright reports/traces on failure; and measure whether parallelizing independent jobs is worth the additional runner cost. Keep quality gates and E2E assertions intact.

## 6. Stack conformance snapshot

- Bun workspaces / strict TypeScript: implemented.
- React / Vite: bootstrap only.
- Tailwind CSS 4: installed and imported.
- shadcn/ui / Radix UI: not installed.
- Zod: health-response schema only; no centralized environment schema.
- Hono: health route only.
- PostgreSQL: not connected.
- Drizzle ORM: dependency only; no schema or adapter.
- Better Auth / RBAC: not installed.
- Vitest: 5 workspace projects, 5 files, 6 test cases.
- Playwright: 1 browser smoke test.
- E2E Inc: not integrated.
- Cloudflare Workers / R2: future targets; not integrated.
- REST `/api/v1`: prefix and health route only.
- OpenAPI: not present.
- Expo / React Native: future; no mobile workspace.

## 7. Recommended sequence

1. **Accept this baseline report** without changing application behavior.
2. **Characterize the existing health path**: API unit/HTTP behavior, API-client transport/validation, React status states, and current E2E bootstrap. Record exact commands and results on the unchanged source.
3. **Choose one small module at a time** for refactoring. For each module: characterize original behavior, run baseline, record known failures, make one narrow change, run focused tests immediately, then run full verification. Stop on any unresolved regression.
4. **Establish shared engineering foundations** in separate changes: Zod environment contract, CORS policy configuration, API error/validation conventions, and test utilities.
5. **Complete the database compatibility spike** before adding PostgreSQL connectivity, schema, or migrations.
6. **Implement authentication and tenant-aware authorization only with negative tests from the start.**
7. **Implement domain modules incrementally**, keeping the financial ledger and audit trail independently testable and transactionally correct.
8. **Improve CI observability and cost** without reducing checks or coverage; benchmark changes against the current run.

## 8. Explicit non-findings and limitations

- No rental-management capability is represented as implemented by this report.
- No legal, tax, accounting, or jurisdiction-specific policy is validated here.
- No production deployment, Cloudflare resource, database, or external integration was inspected or changed.
- No local test run, vulnerability scan, dependency-advisory review, secret scan, runtime performance benchmark, or production security assessment is claimed.
- The passing CI baseline proves only that the current committed scaffold passes the configured checks.

## 9. Audit conclusion

The repository is in a healthy bootstrap state from the perspective of reproducible installation, strict type checking, lint/format checks, builds, and a minimal browser smoke test. It is not yet at the stage where broad refactoring or production-readiness claims are justified. The next engineering investment should be behavior characterization and test depth around the existing health path, followed by foundational runtime/configuration work. Domain implementation should begin only after database, identity, tenancy, and test boundaries are measurable.
