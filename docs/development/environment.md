# Environment configuration

Alquileres validates runtime configuration with Zod before the API starts, when Vite loads its
configuration, and when the browser application initializes. Invalid values fail fast with the
variable name and the violated rule; configuration values are not included in validation errors.

## Variables

| Variable             | Runtime / visibility       | Development behavior                        | Production behavior                                                                 |
| -------------------- | -------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------- |
| `NODE_ENV`           | API and Vite configuration | Defaults to `development`                    | Must be `development`, `test`, or `production`; set explicitly by the deployment |
| `API_HOST`           | API server only            | Defaults to `127.0.0.1`                      | Required                                                                            |
| `API_PORT`           | API server only            | Defaults to `3001`                           | Required; integer from 1 to 65535                                                    |
| `WEB_PORT`           | Vite configuration only    | Defaults to `5173`                           | Used only by the Vite development server; production hosting does not use this port |
| `VITE_API_BASE_URL`  | Public browser bundle      | Defaults to `http://127.0.0.1:3001/api/v1`  | Required; absolute HTTP(S) URL without embedded credentials                       |

The current local API and web addresses are preserved. The API listens on
`http://127.0.0.1:3001`; Vite binds to `127.0.0.1:5173`; the browser API base URL remains
`http://127.0.0.1:3001/api/v1`.

## Runtime boundaries

- `apps/api/src/config/env.ts` parses server variables from the API process environment. It is
  not imported by the web application.
- `apps/web/src/config/vite-env.ts` validates settings consumed by the Vite configuration.
  Vite reads env files for its own configuration process.
- `apps/web/src/config/public-env.ts` accepts only the public browser setting
  `VITE_API_BASE_URL`. Unknown keys such as `API_HOST` and `API_PORT` are discarded.
- The Vite configuration defines only the validated public API URL. It does not serialize the
  complete process environment or any server-only variable into the frontend bundle.
- Any variable prefixed with `VITE_` is public and must never contain credentials, tokens, or
  other secrets.

The CI build uses the local API URL only as a placeholder for a non-deployed validation artifact
when no public URL is configured. A production build outside CI fails unless
`VITE_API_BASE_URL` is supplied explicitly. CI does not deploy that artifact.

## Local setup

Copy `.env.example` to `.env` for local development and adjust values only when needed. Bun
loads the API environment; Vite loads its own environment files for the Vite configuration and
browser-exposed `VITE_` values. Do not add database configuration until the separately approved
PostgreSQL connectivity spike.
