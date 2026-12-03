# Línea base de comportamiento

- Fecha: 2026-12-03
- Rama de caracterización: `quality/behavior-characterization`
- Commit base: `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`
- Alcance: observación del código existente y tests aditivos. No se modifica código productivo.

## Convenciones

- **Hecho verificado:** comportamiento directamente observado en el código del commit base.
- **Sin implementación:** capacidad que no existe en el código inspeccionado.
- **Pendiente de ejecución:** test agregado cuya línea base todavía debe ejecutarse en CI; no se presenta como comportamiento confirmado por ejecución.

## API

### `apps/api/src/application/health-check.ts`

- `checkHealth()` no recibe argumentos ni consulta dependencias; devuelve siempre `{ status: "ok" }`.
- El tipo `HealthStatus` limita el campo a la literal `"ok"`.
- No hay estados degraded/unhealthy, chequeos de dependencias, timestamps ni manejo de errores.
- El test preexistente verifica únicamente el payload fijo.

### `apps/api/src/presentation/http/app.ts`

- Hono monta rutas bajo `/api/v1`.
- Única ruta registrada: `GET /health`, que serializa el resultado de `checkHealth()`.
- Middleware CORS permite los orígenes exactos `http://127.0.0.1:5173` y `http://localhost:5173`, y declara GET/OPTIONS.
- No hay autenticación, autorización, logging de auditoría, middleware de errores, OpenAPI ni rutas de dominio.
- Los tests aditivos de ruta y CORS están pendientes de ejecución.

### `apps/api/src/server.ts`

- Lee `API_HOST` con fallback `127.0.0.1`; lee `API_PORT` con fallback `3001`.
- Convierte el puerto con `Number()` y lanza error si no es entero o queda fuera de 1..65535.
- Inicia `Bun.serve` con `app.fetch` y registra la URL.
- No existe validación centralizada de entorno con Zod. No se probó el proceso de arranque con una matriz de variables de entorno; no se debe inferir cobertura de ese comportamiento.

## Web

### `apps/web/src/main.tsx`

- Busca el elemento `#root`; lanza error si falta.
- Monta `App` con React StrictMode.
- Importa estilos globales.
- No hay manejo alternativo del error de bootstrap.

### `apps/web/src/ui/app.tsx`

- Construye un cliente API al importar el módulo usando `VITE_API_BASE_URL` o el fallback `http://127.0.0.1:3001/api/v1`.
- El estado inicial es `checking`.
- Al montar, ejecuta `api.getHealth()`; resuelve a `online`, cualquier rechazo a `offline`.
- Usa una variable local `active` para impedir setState luego del cleanup del efecto.
- Renderiza un estado accesible mediante `role="status"` y `aria-live="polite"`.
- No hay timeout, retry, cancelación del fetch ni diferenciación entre errores HTTP, transporte o payload.
- La verificación del desmontaje no queda cubierta por una prueba de interfaz automatizada en esta etapa; el guard está presente en código.

## Cliente API y validaciones

### `packages/api-client/src/index.ts`

- `createApiClient(baseUrl)` elimina como máximo una barra final mediante `replace(/\\/$/, "")`.
- `getHealth()` realiza `fetch(${normalizedBaseUrl}/health)` sin opciones explícitas; por defecto fetch usa GET.
- Si `response.ok` es falso, lanza `Error` con el status HTTP y no intenta parsear el body.
- En respuestas exitosas parsea JSON y luego ejecuta `healthResponseSchema.parse`.
- Errores de transporte, parseo JSON y Zod se propagan sin transformación.
- No implementa timeout, retry, abort signal, headers propios ni serialización de errores.
- Se agregaron tests de caracterización de URL, fetch, respuesta exitosa, HTTP no exitoso, JSON inválido, payload inválido y error de transporte. Resultados pendientes de ejecución.

### `packages/validations/src/index.ts`

- El único esquema exportado es `healthResponseSchema`: objeto con `status: z.literal("ok")`.
- El tipo `HealthResponse` se infiere del esquema.
- Zod object usa su comportamiento predeterminado respecto de claves desconocidas (se eliminan al parsear).
- No hay esquema de variables de entorno ni contratos de dominio.

## Shared, config y database

### `packages/shared/src/index.ts`

- Exporta únicamente el tipo discriminado `Result<T, E>`.
- Rama exitosa: `{ ok: true, value: T }`; rama de error: `{ ok: false, error: E }`.
- Es un tipo TypeScript sin función ni comportamiento runtime.
- Se agregaron tests de ambas formas estructurales; pendientes de ejecución.

### `packages/config`

- Exporta `./typescript` apuntando a `tsconfig.base.json`.
- Los proyectos actuales extienden el `../../tsconfig.base.json` raíz o el `../../tsconfig.base.json` correspondiente; el archivo `packages/config/tsconfig.base.json` no está referenciado por los tsconfigs de las apps.
- El tsconfig raíz y el de config comparten opciones strict similares, pero no son idénticos.
- No implementa validación runtime ni carga de variables de entorno.

### `packages/database`

- Declara `drizzle-orm` como dependencia.
- No hay driver PostgreSQL, conexión, schema Drizzle, migraciones ni tests.
- README declara explícitamente diferido el contrato de conexión hasta completar el spike Bun/Cloudflare Workers/PostgreSQL (ADR 0002).

## Configuración y entorno

- `.env.example` existe y documenta `NODE_ENV`, `API_HOST`, `API_PORT`, `WEB_PORT` y `VITE_API_BASE_URL`.
- `DATABASE_URL` está omitida intencionalmente hasta completar el spike PostgreSQL.
- Vite toma `WEB_PORT` directamente con fallback 5173.
- El API toma `API_HOST` y `API_PORT` directamente de `process.env`.
- No hay esquema centralizado Zod para validar estas variables.

## Límites de lo observado

El repositorio no implementa autenticación, RBAC, multi-tenancy, persistencia, propiedades, contratos, pagos, ledger, reclamos, notificaciones ni cargas documentales. Los documentos de arquitectura describen objetivos y decisiones, no funcionalidades ejecutables.
