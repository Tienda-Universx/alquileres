# Revisión de seguridad

## Alcance y límites

Revisión estática de `main` en `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`: código, configuración, manifiestos, workflow, `.gitignore`, `.env.example`, ADR y modelo de autorización.

No se ejecutó pentest, fuzzing, SAST, secret scanning del historial, `bun audit`, ni un escaneo de infraestructura. Los endpoints de Dependabot/code-scanning no fueron verificables mediante las herramientas disponibles. Por lo tanto, no se afirma que las dependencias estén libres de vulnerabilidades ni que GitHub Advanced Security esté habilitado.

## 1. Vulnerabilidades demostradas

**No se identificó una vulnerabilidad explotable demostrada en el código actual inspeccionado.**

La única ruta API es un health check público que devuelve un estado constante. No procesa identidad, datos de usuario, archivos, SQL ni recursos tenant-owned. Esta conclusión es limitada al scaffold y no equivale a una certificación.

## 2. Riesgos potenciales

### R-SEC-01 — Main sin protección de rama demostrada

La API de branches devuelve `protected: false`; `protection.enabled` es false y required status checks están `off` con listas vacías. La API de rulesets del repositorio, consultada con `includes_parents=true`, devolvió `[]`. La lectura directa de branch protection devolvió HTTP 403 por permisos de la integración y el endpoint organizacional de rulesets no está disponible en el conector. Por tanto, no se pudo verificar la política organizacional ni descartar reglas organizacionales. No se identificó una protección clásica verificable; no se afirma que se pueda saltar CI con certeza. Confirmar en GitHub con permisos administrativos. Si no hay reglas aplicables, exigir PR, revisión, checks Quality/E2E, prohibir force-push y borrado. Prioridad P1.

### R-SEC-02 — Autenticación y autorización ausentes

No hay Better Auth, sesiones, RBAC ni políticas de dominio. Es una ausencia planificada del scaffold, no una vulnerabilidad de una ruta de negocio existente. Antes de cualquier endpoint protegido debe aplicarse default deny, principal derivado de sesión y autorización backend contextual. Prioridad P1 como bloqueo de producto.

### R-SEC-03 — Tenancy aún no es ejecutable

No existen tablas tenant-owned, contexto transaccional, FKs compuestas ni RLS. No puede afirmarse aislamiento. Antes de CRUD se requieren tests negativos con dos organizaciones, membership revocada, joins, batch, jobs y reuso de conexión. Prioridad P1 previa a persistencia.

### R-SEC-04 — Configuración de CORS local

El allowlist está limitado a dos orígenes localhost. No se usa wildcard. Para despliegue se debe configurar allowlist exacta por entorno. No activar cookies/credentials sin revisar SameSite, Secure, trusted origins y CSRF. Prioridad P2.

### R-SEC-05 — Variables sin validación centralizada

API y Vite leen variables directamente; API valida solo el rango numérico de API_PORT. El riesgo futuro principal es mezclar secretos server-only con variables públicas Vite. Separar schemas y no imprimir valores secretos. Prioridad P2.

### R-SEC-06 — Supply chain de GitHub Actions

Workflow usa `actions/checkout@v4` y `oven-sh/setup-bun@v2` por tags. El run #124 registró warning de Node 20 de checkout@v4 forzado a Node 24. Los tags de acciones no fijan un commit inmutable. Actualizar a runtime soportado y evaluar pinning por SHA completo más Dependabot. Prioridad P2.

### R-SEC-07 — Proceso de disclosure no visible

No hay `SECURITY.md` en el árbol. Tampoco se observó configuración versionada de Dependabot. No se pudo verificar el estado de alertas del repositorio. Definir canal privado de reporte, SLA de triage, política de disclosure y responsables. Prioridad P2.

## 3. Controles presentes

- `tsconfig.base.json` activa strict mode, `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes`.
- `.gitignore` excluye `.env`, `.env.*` y conserva solo `.env.example`.
- `.env.example` no contiene secretos y omite DATABASE_URL hasta completar ADR 0002.
- CI declara `permissions: contents: read`.
- CI instala con `bun install --frozen-lockfile`.
- Concurrency cancela ejecuciones obsoletas de la misma ref.
- CORS no usa wildcard y restringe orígenes a localhost.
- El API no devuelve mensajes de error internos porque todavía no tiene handlers de negocio ni middleware de errores.

Estos controles son adecuados al scaffold, pero no sustituyen authn/authz, secret scanning o seguridad de datos.

## 4. Controles ausentes para antes de producción

1. Better Auth con cookies seguras, trusted origins, expiración/rotación y revocación.
2. RBAC de capacidades + políticas de dominio por Membership, Party, mandato y recurso.
3. Scope explícito organization_id, FKs compuestas, RLS/ FORCE RLS y rol DB no propietario/BYPASSRLS.
4. Auditoría transaccional con actor, organización, recurso, instante, correlation ID y resultado.
5. Validación Zod de params/query/body/headers, entorno, webhooks y proveedores.
6. Rate limiting y protección contra abuso en endpoints públicos/sensibles.
7. Headers de seguridad apropiados al frontend y política CSP cuando se defina el hosting.
8. Manejo de errores estable, sanitizado y sin filtración de detalles.
9. Secret scanning, Dependabot/advisories y proceso de respuesta a vulnerabilidades.
10. Seguridad de R2: object keys opacos, autorización sobre el recurso antes de URL corta, TTL mínimo, cuarentena y retención.
11. Idempotencia, verificación de firmas de webhook y replay protection.
12. Tests de autorización, IDOR, tenant isolation, jobs y pool reuse.

## 5. Recomendaciones preventivas

- No implementar endpoints de negocio hasta definir el middleware de identidad y el contrato de contexto.
- No confiar en organization_id, owner, tenant, roles, precios o moneda enviados por navegador.
- No registrar credenciales, tokens, datos identificatorios ni payloads financieros completos.
- Usar roles de DB con privilegios mínimos y separar rol de migración de rol runtime.
- Mantener claves/secretos fuera de bundle Vite y del log.
- Tratar los documentos de autorización y finanzas como diseño; exigir tests y controles DB para cada invariante.
