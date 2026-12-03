# Plan de implementación — Fase 1

- Estado: **propuesta para aprobación; no autorizada ni ejecutada**.
- Fecha de preparación: 2026-12-03.
- Baseline auditada: `main` en `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`.
- Restricción: no incluye refactorización de dominio, persistencia, autenticación ni cambios irreversibles.
- Stack y ADR: preservar Bun, TypeScript, React/Vite, Hono, Zod y el ADR 0002. No introducir driver, conexión, `DATABASE_URL`, schema ni migraciones PostgreSQL.

## 1. Alcance y orden

La fase se divide en PRs pequeños. No agrupar configuración, CORS, API client y CI en un único cambio.

| Orden | Entrega                         | Tipo                                    | Dependencias                                                                           |
| ----- | ------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------- |
| 0     | Gobierno de `main`               | Configuración GitHub, fuera del código | Decisión del mantenedor y acceso de administración                                     |
| 1     | Contrato de configuración Zod   | PR de código acotado                    | Defaults y variables aprobados                                                         |
| 2     | CORS por entorno                | PR de código acotado                    | Contrato de configuración y orígenes aprobados                                         |
| 3     | Errores tipados del API client  | PR de código acotado                    | Contrato de error aprobado; puede desarrollarse en paralelo después del baseline      |
| 4     | Diagnóstico CI/E2E              | PR de workflow separado                 | Nombres de checks estables y política de artifacts                                    |
| 5     | Verificación de integración     | CI y revisión                            | PRs anteriores aprobados                                                              |

El orden 0 es una decisión de gobierno y debe preceder a la integración de nuevas funcionalidades. Los PRs 1–4 son independientes entre sí salvo las dependencias indicadas. Cada uno debe tener su propia revisión, CI y aceptación.

## 2. Baseline de gobierno de `main`

### Evidencia consultada

- `GET /repos/Tienda-Universx/alquileres/branches/main`: devuelve `protected: false`; el objeto `protection` informa `enabled: false`, `required_status_checks.enforcement_level: off`, `contexts: []` y `checks: []`.
- `GET /repos/Tienda-Universx/alquileres/rulesets?per_page=100&includes_parents=true`: devuelve una lista vacía.
- `GET /repos/Tienda-Universx/alquileres/branches/main/protection`: no se pudo leer; GitHub devolvió HTTP 403 `Resource not accessible by integration`.
- `GET /orgs/Tienda-Universx/rulesets`: el conector no permite ese endpoint organizacional.
- Metadata del repositorio: permite squash, merge commit y rebase; esto describe métodos habilitados, no requisitos de protección.

### Conclusión limitada

No hay branch protection clásica ni required checks visibles en el objeto de branch. La consulta de rulesets del repositorio, incluso con `includes_parents=true`, no devolvió reglas. **No se pudo verificar directamente la configuración organizacional** debido a las limitaciones de permisos/endpoints. Por tanto, no se afirma que no existan reglas organizacionales ni que sea definitivamente posible integrar sin CI. La evidencia disponible sí muestra que no hay un control de rama verificable por la configuración clásica del repositorio.

### Propuesta para aprobación

- Exigir PR para cambios a `main`.
- Exigir al menos una aprobación humana independiente; decidir si el autor puede aprobar su propio PR (recomendación: no).
- Invalidar aprobaciones cuando cambie el diff y exigir aprobación del último push.
- Exigir los checks estables `quality` y `e2e`, exitosos y actualizados contra la base.
- Resolver conversaciones de revisión antes de integrar.
- Deshabilitar force-push y borrado de `main`.
- Restringir bypass a una lista mínima de administradores y documentar cuándo se permite.
- No cambiar reglas hasta que el mantenedor confirme la política y se verifique en GitHub.

### Archivos afectados y pruebas

No hay archivos de código afectados. La aceptación se comprueba en GitHub: reglas activas sobre `main`, PR sin aprobación bloqueado, PR sin `quality`/ `e2e` bloqueado, force-push y borrado impedidos, y bypass restringido. Probar los bloqueos en un repositorio de ensayo o rama desechable, nunca forzando un PR fallido a `main`.

## 3. A — Configuración y entorno

### Objetivo y problema real

Validar una sola vez las variables que cada runtime consume. Hoy API y Vite leen variables directamente; el API valida parcialmente el puerto, pero no existe contrato Zod centralizado. Esto distribuye defaults y errores y hace más difícil distinguir configuración privada del servidor de valores públicos del navegador.

### Archivos candidatos

- Crear `apps/api/src/config/env.ts` para configuración server-only.
- Crear un módulo específico para la configuración de Vite/cliente, por ejemplo `apps/web/src/config/public-env.ts`; validar `WEB_PORT` desde `apps/web/vite.config.ts`, que se ejecuta en Node.
- Modificar `apps/api/src/server.ts` para consumir el objeto parseado, sin volver a leer `process.env` dispersamente.
- Modificar `apps/web/vite.config.ts` y el punto de lectura de `import.meta.env` en la aplicación.
- Actualizar `.env.example` y documentación de entorno.
- Reutilizar `packages/validations` solo si hay schemas verdaderamente compartidos; no importar configuración server-only en el bundle web.

### Comportamiento que debe preservarse

- API local: host `127.0.0.1`, puerto `3001`.
- Web local: puerto `5173`.
- URL pública local del API: `http://127.0.0.1:3001/api/v1`.
- El puerto API debe continuar limitado a enteros de 1 a 65535.
- No agregar `DATABASE_URL` ni otros secretos de base de datos.
- No exponer valores server-only mediante prefijo `VITE_`, imports compartidos o logs.

### Contrato propuesto (requiere aprobación)

- Schemas Zod separados por runtime: server API, configuración de build/dev Vite y configuración pública de browser.
- `NODE_ENV` con valores permitidos explícitos y comportamiento definido para test/development/production.
- Defaults actuales conservados únicamente donde sean apropiados para desarrollo local.
- En producción, exigir explícitamente los valores que dependen del deployment; no inventar dominios ni defaults.
- Fail-fast con errores que nombren la variable y la regla incumplida, sin imprimir valores sensibles.
- Parsear una vez en el bootstrap de cada runtime y exportar configuración tipada e inmutable.
- `VITE_API_BASE_URL` se considera pública por diseño; nunca colocar secretos allí.

### Tests

- Defaults locales actuales.
- Variables requeridas ausentes por entorno.
- `NODE_ENV` desconocido.
- Puertos vacíos, no numéricos, decimales y fuera de rango.
- URL base inválida y URL válida.
- Vite config con `WEB_PORT` válido/inválido.
- Aislamiento entre variables server-only y variables públicas.
- Inspección del bundle de producción para demostrar que ningún valor server-only aparece.
- Errores de parseo sin filtrar secretos.

### Riesgos y aceptación

Riesgos: diferencias entre Bun y Vite, variables que Vite resuelve durante build, cambios involuntarios de defaults y exposición de secretos. Aceptar cuando cada runtime valida sus variables antes de usarlas, los defaults locales siguen funcionando, producción no depende de defaults inseguros, los mensajes son accionables y los tests/bundle confirman separación.

### Dependencias

Requiere aprobación de defaults y matriz de variables por entorno. Es prerequisito de CORS configurable. No depende de PostgreSQL.

## 4. B — CORS por entorno

### Objetivo y problema real

Sustituir la allowlist local fija de `apps/api/src/presentation/http/app.ts` por una política explícita por entorno. Hoy se permiten exactamente `http://127.0.0.1:5173` y `http://localhost:5173`; no hay orígenes configurables para preview/staging/producción.

### Archivos candidatos

- `apps/api/src/presentation/http/app.ts`.
- Configuración validada creada en el PR A.
- `.env.example` y docs de despliegue, si corresponde.
- Tests de la app HTTP.

### Comportamiento que debe preservarse

En desarrollo, ambos orígenes locales existentes deben seguir permitidos. Orígenes no configurados no deben recibir `Access-Control-Allow-Origin`. Health sigue respondiendo 200 y preflight para el origen local permitido mantiene su respuesta actual.

### Contrato propuesto (requiere aprobación)

- Allowlist exacta de origins completos: esquema + host + puerto; normalización definida y sin coincidencias por sufijo.
- Development: conservar los dos localhost actuales.
- Test: lista explícita de test, sin wildcard.
- Production: lista no vacía de orígenes HTTPS aprobados; no inferir dominios.
- Sin `*` y sin `credentials: true` hasta aprobar conjuntamente Better Auth, cookies, trusted origins, SameSite, Secure y CSRF.
- Métodos y headers mínimos por endpoint; mantener GET/OPTIONS para health.
- Origen desconocido: no emitir allow-origin; no tratar CORS como mecanismo de autenticación.
- Evitar reflejar ciegamente el Origin recibido.

### Tests

- Cada origin permitido por entorno.
- Origin no permitido y origin parecido (subdominio/sufijo/puerto distinto).
- Origin ausente.
- Preflight permitido y método/header no permitido.
- No wildcard ni credentials mientras no exista decisión de sesión.
- Comportamiento de `Vary: Origin` cuando aplique.
- Tests de regresión de los dos origins localhost actuales.

### Riesgos y aceptación

Riesgos: bloquear previews legítimos, confiar en dominios mal escritos o confundir CORS con autorización. Aceptar cuando la allowlist es exacta, se valida por entorno, los tests negativos pasan y el comportamiento local queda intacto.

### Dependencias

Depende del PR A y de que el mantenedor proporcione/apruebe origins de preview, staging y producción. Debe coordinarse más adelante con trusted origins de Better Auth.

## 5. C — Contrato de errores del API client

### Objetivo y problema real

Distinguir de forma estable fallos HTTP, transporte, JSON y validación de schema. Hoy `packages/api-client/src/index.ts` lanza un `Error` genérico para HTTP no exitoso y propaga errores nativos de fetch, parseo JSON y Zod sin un contrato unificado.

### Archivos candidatos

- `packages/api-client/src/index.ts`.
- Nuevos tipos/errores exportados desde `packages/api-client` (en el mismo paquete, sin crear abstracciones globales innecesarias).
- Tests `packages/api-client/src/index.test.ts` y `index.characterization.test.ts`.
- Consumidores actuales del API client, principalmente `apps/web/src/ui/app.tsx`, solo si necesitan adaptación mínima.

### Comportamiento que debe preservarse

- `createApiClient(baseUrl)` y `getHealth()` conservan sus firmas públicas salvo aprobación.
- `getHealth()` sigue devolviendo una Promise y rechazándola ante fallos.
- Método GET, path `/health`, validación Zod del payload y estado offline actual de la UI se mantienen.
- No introducir retries, timeout ni cancelación en este PR sin requisitos separados.
- No alterar la normalización de URL caracterizada por PR #4.

### Contrato propuesto (requiere aprobación)

Errores tipados que sigan siendo instancias de `Error` y expongan un discriminante estable:

- `http`: status numérico y metadatos seguros de respuesta; no incluir bodies potencialmente sensibles por defecto.
- `transport`: fallo al completar fetch; preservar `cause` sin asumir que todo error de red tiene la misma causa.
- `json`: la respuesta fue recibida pero no se pudo parsear como JSON.
- `validation`: JSON válido que no satisface el schema; exponer issues estructurados y acotados, no el payload completo.
- Nombre y mensaje aptos para logs/UI, sin URLs con credenciales, headers, tokens ni body sensible.
- El consumidor puede discriminar por `kind`; el contrato no depende de mensajes de error del runtime.
- Compatibilidad: mantener el rechazo Promise y el subtipo `Error`; definir política para statusText/requestId antes de incluirlos.

### Tests

- HTTP 4xx/5xx y status conservado.
- Fetch rechazado por transporte.
- JSON inválido.
- JSON válido pero Zod inválido.
- Respuesta válida.
- Que cada error sea `instanceof Error` y tenga `kind` correcto.
- No exponer response body, authorization headers ni datos sensibles.
- UI conserva estado offline cuando se rechaza la Promise.
- Compatibilidad de URL y GET preservada.

### Riesgos y aceptación

Riesgos: romper consumidores que inspeccionen `message`, filtrar datos del servidor, clasificar mal fallos de parseo o acoplar el cliente a Hono. Aceptar cuando los cuatro fallos se distinguen, el contrato es documentado, el comportamiento actual sigue pasando y no se filtran datos sensibles.

### Dependencias

Requiere aprobación del shape público de error. Puede desarrollarse en paralelo con A/B luego de congelar la línea base, pero debe integrarse en PR separado.

## 6. D — Gobierno y CI

### D1. Gobierno

Se implementa fuera del repositorio desde settings/rulesets de GitHub, solo después de la aprobación de política del mantenedor. Debe cubrir PR obligatorio, revisión, checks `quality` y `e2e`, actualización contra base, resolución de conversaciones, force-push, borrado y bypass. La verificación se realiza en GitHub y con un repositorio/branch de ensayo; no se intenta un merge fallido contra `main`.

### D2. Mejoras de workflow

#### Objetivo y problema real

La CI ya ejecuta format, lint, typecheck, Vitest, build y Playwright con `permissions: contents: read`. Los logs de run #143 aún muestran warning de Node.js 20 en `actions/checkout@v4`. Playwright usa `trace: retain-on-failure`, pero el workflow no publica reportes/trazas como artifacts.

#### Archivos candidatos

- `.github/workflows/ci.yml`.
- Posiblemente documentación de contribución/CI.
- No tocar `bun.lock` ni dependencias de aplicación por esta tarea.

#### Comportamiento que debe preservarse

- Triggers `pull_request`, push a `main` y `workflow_dispatch`.
- Jobs y nombres estables `quality` y `e2e`.
- E2E depende de Quality.
- Instalación congelada `bun install --frozen-lockfile`.
- Playwright mantiene trace on failure.
- Permisos mínimos y cancelación de runs obsoletos.

#### Contrato propuesto (requiere aprobación)

- Actualizar checkout a una versión compatible con Node 24, después de comprobar release y compatibilidad.
- Revisar pinning de Actions a SHA completo verificable y política de updates.
- Publicar `test-results` y/o `playwright-report` con `if: failure()`, retención corta y sin secretos/PII.
- Mantener checks `quality` y `e2e` como nombres estables para branch protection.
- No introducir caché o paralelización sin medición reproducible.
- No reducir tests ni saltar Quality/E2E.

#### Tests y aceptación

- CI completa sobre PR con ambos jobs exitosos.
- Provocar fallo controlado en una rama de prueba para confirmar que el artifact se publica y es descargable; no provocar fallos en main.
- Verificar que artifacts no contienen secretos ni datos personales.
- Confirmar que los nombres de checks que se configuren en GitHub corresponden exactamente a los jobs.
- Confirmar permisos mínimos en cada job.
- Verificar checkout y Actions actualizados sin warnings de runtime obsoleto.

#### Riesgos y dependencias

Riesgos: seleccionar un tag incompatible, artifacts grandes o sensibles, renombrar jobs y romper required checks. D2 depende de la decisión de pinning, retención y política de actualizaciones. D1 precede a la adopción de los required checks.

## 7. Secuencia de PRs y criterios de salida

1. **PR A — runtime config Zod:** solo schemas/config y tests.
2. **PR B — CORS configurable:** allowlist por entorno y tests; depende de A.
3. **PR C — errores API client:** error discriminado, compatibilidad y tests.
4. **PR D — CI diagnostics/actions:** workflow y docs CI; separado de A/B/C.
5. **Gobierno GitHub:** aplicar reglas acordadas en main y verificar los bloqueos; cambio de configuración, no código.
6. **Cierre:** todos los PRs con Quality/E2E success sobre SHA exacto, revisión humana, diff acotado y docs actualizadas.

No fusionar PRs automáticamente. No avanzar al primer endpoint de negocio en esta fase.

## 8. Decisiones que requiere el mantenedor

1. **Protección de main:** PR obligatorio, número de approvals, autor puede/no puede aprobar, stale approvals, CODEOWNERS, conversación resuelta, force-push/borrado, bypass/admin.
2. **Required checks:** confirmar `quality` y `e2e` como checks requeridos y política de branch up-to-date.
3. **Configuración:** matriz por entorno de NODE_ENV, API_HOST, API_PORT, WEB_PORT y VITE_API_BASE_URL; qué valores tienen default en desarrollo y cuáles son obligatorios en producción.
4. **CORS:** origins exactos de local, preview, staging y producción; confirmar que credentials queda deshabilitado hasta diseñar sesión.
5. **Errores HTTP/client:** forma final del discriminante, statusText/requestId, tratamiento de issues Zod, mensajes UI y compatibilidad para consumidores futuros.
6. **Spike PostgreSQL:** autorizar alcance y tiempo; decidir si incluye Workers local y entorno Hyperdrive de prueba, mediciones, presupuesto y creación de recursos facturables. Candidato `Drizzle + pg` sigue siendo hipótesis, no decisión.
7. **Autenticación/tenancy futuro:** Better Auth plugins, cookies/sesiones, revocación, trusted origins, User–Membership–Party, capabilities RBAC, policies de dominio, RLS y pruebas de aislamiento. No iniciar auth/tenancy sin modelo y decisiones aprobados.

## 9. Fuera de alcance

- Driver, conexión, `DATABASE_URL`, schema, migraciones o recursos PostgreSQL/Hyperdrive.
- Better Auth, RBAC, sesiones, memberships o endpoints tenant-owned.
- CRUD inmobiliario, contratos, documentos, pagos o ledger.
- Cambios de producción fuera de A/B/C/D aprobados.
- Cambios de infraestructura, despliegues o recursos cloud.
- Refactorizaciones generales, microservicios o dependencias no justificadas.

**Criterio rector:** cada decisión debe quedar aprobada, cada PR debe tener un objetivo único, y ningún resultado se considera terminado sin tests y CI sobre el SHA exacto.
