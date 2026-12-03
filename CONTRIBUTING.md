# Contributing

Read [AGENTS.md](./AGENTS.md) before making changes.

1. Use a focused branch and Conventional Commit message.
2. Respect package ownership and Clean Architecture boundaries.
3. Add tests for behavior changes and update architecture docs when decisions change.
4. Run `bun install`, `bun run verify`, and relevant E2E tests.
5. Open a PR with scope, security impact, decisions, and exact verification evidence.

Bun is the only supported package manager. TypeScript strict mode is mandatory. Do not commit secrets, personal data, environment files, or generated output. Backend authorization and tenant isolation must never rely on frontend checks. Never claim checks passed unless actually run.

By contributing, you agree that contributions are distributed under GNU AGPL-3.0.
