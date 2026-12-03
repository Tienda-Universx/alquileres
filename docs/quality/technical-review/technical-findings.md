# Hallazgos técnicos

## Método y alcance

Auditoría estática del árbol completo de `main` en `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`: 58 archivos versionados. Se inspeccionaron manifiestos, fuentes, tests, configuración, lockfile, documentación de arquitectura y workflow CI. No hubo checkout local ni ejecución local. Los resultados de CI se consultaron en GitHub.

Prioridades: P0 crítico inmediato; P1 alto impacto/bloqueante antes de ampliar el producto; P2 mejora relevante; P3 conveniencia o evolución futura. La ausencia de una funcionalidad planificada se identifica como ausencia, no como vulnerabilidad de un flujo que no existe.

## P1 — alta prioridad

### F-001 — La rama principal no tiene protección demostrada

- **Ubicación:** configuración de GitHub para `refs/heads/main` (fuera del árbol de código).
- **Evidencia actualizada (2026-12-03):** la API de branches devuelve `protected: false`; el objeto `protection` informa `enabled: false`, `required_status_checks.enforcement_level: off`, `contexts: []` y `checks: []`. La consulta `GET /repos/Tienda-Universx/alquileres/rulesets?per_page=100&includes_parents=true` devolvió `[]`. La lectura directa de branch protection devolvió HTTP 403 (`Resource not accessible by integration`) y el conector no permite consultar `/orgs/Tienda-Universx/rulesets`.
- **Límite:** no se pudo inspeccionar directamente la configuración organizacional. No se afirma que no existan reglas organizacionales ni que sea definitivamente posible integrar sin CI; no hay controles de rama verificables en la configuración clásica consultada.
- **Problema:** no se demuestra desde la configuración de rama clásica una barrera que impida integrar cambios sin pasar CI o revisión.
- **Consecuencia:** una escritura directa o integración incorrecta puede saltarse los controles automatizados.
- **Impacto funcional:** regresiones pueden llegar a main.
- **Riesgo de seguridad:** riesgo de proceso/supply chain; no es una vulnerabilidad de runtime.
- **Prioridad/esfuerzo:** P1; bajo a medio.
- **Dependencias:** confirmar si la organización usa Rulesets, que no quedaron verificados.
- **Propuesta:** confirmar reglasets; exigir PR, revisión y checks Quality/E2E requeridos; impedir force-push y borrado de main.
- **Tests de protección:** no aplica a código. Verificar con API/UI que las reglas estén activas y que un PR sin checks no pueda integrarse.

### F-002 — No existe identidad, autorización ni aislamiento multi-tenant ejecutable

- **Ubicación:** `apps/api/src/presentation/http/app.ts`; ausencia de módulos en `apps/api/src/domain/`, `application/` y `infrastructure/`; manifiestos de `apps/api`.
- **Evidencia:** la API registra únicamente `GET /health`; Hono es la única dependencia runtime de API. Better Auth, RBAC, sesiones, Membership y políticas de dominio no están implementados.
- **Problema:** la arquitectura de seguridad está documentada, pero no existe enforcement backend.
- **Consecuencia:** no se puede implementar de forma segura una operación tenant-owned reutilizando solo el scaffold actual.
- **Impacto funcional:** ningún flujo de usuarios, organizaciones o alquileres existe todavía.
- **Riesgo de seguridad:** no hay aislamiento verificable porque aún no hay datos tenant-owned; sería crítico exponerlos sin esos controles.
- **Prioridad/esfuerzo:** P1 bloqueante previo al primer endpoint protegido; esfuerzo alto y dividido en etapas.
- **Dependencias:** decisión final de Better Auth, modelo de identidad/Party y spike DB.
- **Propuesta:** implementar autenticación, Membership vigente, capabilities, políticas de dominio, scope por organización y pruebas negativas antes de CRUD.
- **Tests necesarios:** anónimo, membership suspendida/revocada, capability ausente, ID de otro tenant, Party no relacionada, rol revocado, job obsoleto y acceso externo sin grant.

### F-003 — Conectividad PostgreSQL permanece intencionalmente diferida

- **Ubicación:** `packages/database/package.json`, `packages/database/src/README.md`, ADR 0002.
- **Evidencia:** solo se declara `drizzle-orm@0.45.1`; no hay driver, factory, schema, migraciones, URL ni tests DB.
- **Problema:** no existe adaptador de persistencia ni una estrategia validada para ambos runtimes.
- **Consecuencia:** cualquier funcionalidad que necesite estado persistente depende de una decisión previa.
- **Impacto funcional:** no se pueden persistir usuarios, propiedades, contratos ni movimientos.
- **Riesgo de seguridad:** diseñar tenancy antes de definir transacciones/pooling puede producir fugas de contexto.
- **Prioridad/esfuerzo:** P1 bloqueante antes de persistencia; esfuerzo medio para spike y alto para implementación.
- **Dependencias:** ADR 0002 y resultados reproducibles del spike.
- **Propuesta:** ejecutar spike sin recursos productivos; comparar primero Drizzle + `pg` en Bun y Workers con Hyperdrive, y evaluar Postgres.js como alternativa. Registrar resultados y decisión en nuevo ADR.
- **Tests necesarios:** transacciones, rollback, concurrencia, TLS, timeouts, pooling, prepared statements, `SET LOCAL`, limpieza de tenant context y reuso de conexiones.

## P2 — mejoras relevantes

### F-004 — Variables de entorno sin esquema centralizado

- **Ubicación:** `apps/api/src/server.ts`, `apps/web/vite.config.ts`, `.env.example`.
- **Evidencia:** API lee `API_HOST` y `API_PORT` directamente; solo valida que el puerto sea entero entre 1 y 65535. Vite convierte `WEB_PORT` con `Number()`. La URL web se lee directamente desde `import.meta.env`.
- **Problema:** no existe contrato runtime Zod ni separación explícita entre configuración privada de servidor y variables públicas del navegador.
- **Consecuencia:** configuración inválida o incompleta falla de forma dispersa y puede ser difícil de diagnosticar.
- **Impacto funcional:** errores de arranque o de conexión mal configurada.
- **Riesgo de seguridad:** riesgo futuro si secretos se mezclan con variables `VITE_*`; hoy `VITE_API_BASE_URL` es una URL pública y no se observa un secreto.
- **Prioridad/esfuerzo:** P2; medio.
- **Dependencias:** decidir configuración por runtime y entornos.
- **Propuesta:** schemas separados server-only y Vite-public, parseados una vez al inicio; fail-fast sin imprimir valores sensibles; mantener `.env.example` sincronizado.
- **Tests necesarios:** variables ausentes, tipos incorrectos, puertos fuera de rango, URL malformada y garantía de que secretos no se exportan al bundle.

### F-005 — CORS está limitado a orígenes localhost hard-coded

- **Ubicación:** `apps/api/src/presentation/http/app.ts`.
- **Evidencia:** allowlist fija con `http://127.0.0.1:5173` y `http://localhost:5173`; métodos GET y OPTIONS.
- **Problema:** no hay configuración de orígenes por entorno.
- **Consecuencia:** un frontend desplegado en otro origen no podrá consumir la API sin cambiar configuración.
- **Impacto funcional:** bloqueante para despliegue web cross-origin.
- **Riesgo de seguridad:** no se encontró wildcard; no es una vulnerabilidad actual. No habilitar credentials sin política explícita de orígenes.
- **Prioridad/esfuerzo:** P2; bajo.
- **Dependencias:** dominios/entornos de despliegue y modelo de cookies.
- **Propuesta:** allowlist exacta validada por entorno; métodos y headers mínimos; revisar credentials cuando se implemente sesión.
- **Tests necesarios:** origen permitido, no permitido, preflight, headers y credentials según configuración.

### F-006 — Dos fuentes de configuración TypeScript y paquete config sin uso

- **Ubicación:** `tsconfig.base.json`, `packages/config/tsconfig.base.json`, `packages/config/package.json`, tsconfigs de apps/paquetes.
- **Evidencia:** los proyectos extienden el archivo raíz. El preset de `packages/config` no es referenciado y sus opciones no son idénticas al root.
- **Problema:** existe una abstracción publicada por workspace sin consumidores y con riesgo de divergencia.
- **Consecuencia:** cambios de strictness podrían aplicarse a unos proyectos y no a otros.
- **Impacto funcional:** bajo hoy; deuda de mantenimiento.
- **Riesgo de seguridad:** indirecto, si la divergencia reduce controles de tipos.
- **Prioridad/esfuerzo:** P2; bajo.
- **Dependencias:** decidir si el paquete será propietario de presets compartidos.
- **Propuesta:** elegir una única fuente de verdad o presets explícitos realmente consumidos; preservar todas las opciones strict efectivas.
- **Tests necesarios:** ejecutar typecheck de todos los workspaces y comparar opciones efectivas antes/después.

### F-007 — Tests de main caracterizan solo el camino feliz del scaffold

- **Ubicación:** tests de `apps/web`, `apps/api`, `packages/api-client`, `packages/shared`, `packages/validations` y `tests/bootstrap.spec.ts`.
- **Evidencia:** 5 archivos Vitest con 6 casos; el test React solo comprueba que el cliente tenga `getHealth`; el test del API client también solo comprueba presencia de método; E2E verifica heading y health conectado.
- **Problema:** los tests no cubren errores HTTP, transporte, ciclo de vida real del componente, ni comportamiento de negocio (aún inexistente).
- **Consecuencia:** cambios futuros pueden romper comportamiento sin que la suite actual lo detecte.
- **Impacto funcional:** riesgo de regresión.
- **Riesgo de seguridad:** la suite no ofrece evidencia de autorización o aislamiento.
- **Prioridad/esfuerzo:** P2; medio.
- **Dependencias:** mantener PR #4 como cambio separado y revisarlo antes de merge; su caracterización extendida no está en main.
- **Propuesta:** completar tests por comportamiento real a medida que se agreguen módulos; no perseguir cobertura porcentual sin invariantes.
- **Tests necesarios:** estados checking/online/offline, HTTP no exitoso, JSON/Zod inválido, error de red, CORS denegado y E2E de error visible.

### F-008 — Gestión de vulnerabilidades y seguridad de dependencias no verificable

- **Ubicación:** raíz del repositorio y `.github/workflows/ci.yml`.
- **Evidencia:** el árbol auditado no contiene `SECURITY.md`, configuración Dependabot ni workflow de auditoría de dependencias. La CI no ejecuta un audit de paquetes.
- **Problema:** no hay proceso visible en el repositorio para reportes de vulnerabilidad ni verificación recurrente de advisories.
- **Consecuencia:** la detección y respuesta dependen de controles externos no observados.
- **Impacto funcional:** no inmediato en scaffold.
- **Riesgo de seguridad:** exposición a dependencias vulnerables sin alerta automatizada demostrada.
- **Prioridad/esfuerzo:** P2; bajo a medio.
- **Dependencias:** política de seguridad del proyecto y capacidades GitHub disponibles.
- **Propuesta:** añadir política de disclosure, habilitar Dependabot alerts/security updates si la cuenta lo permite y ejecutar un audit compatible con Bun en CI.
- **Tests necesarios:** comprobar que el workflow falla o informa cuando se introduce una dependencia con advisory conocido en un entorno de prueba.

### F-009 — CI no conserva artifacts de diagnóstico y checkout usa runtime obsoleto

- **Ubicación:** `.github/workflows/ci.yml`, `playwright.config.ts`.
- **Evidencia:** workflow usa `actions/checkout@v4`; el run #124 emite warning de Node.js 20 deprecado para checkout@v4, forzado a Node 24. Playwright usa `trace: retain-on-failure`, pero no existe paso de upload de `test-results` o `playwright-report`.
- **Problema:** riesgo de incompatibilidad futura y pérdida de trazas al terminar el runner.
- **Consecuencia:** mantenimiento y diagnóstico de fallos más costosos.
- **Impacto funcional:** no afecta el resultado actual de CI.
- **Riesgo de seguridad:** supply chain por tags mutables, compartido con el uso de actions por tag.
- **Prioridad/esfuerzo:** P2; bajo.
- **Dependencias:** política de actualización y retención de artifacts.
- **Propuesta:** migrar a una versión Node 24 compatible de checkout, revisar y fijar actions por SHA completo; publicar artifacts E2E con retención acotada y condición `if: failure()`.
- **Tests necesarios:** validar que un E2E fallido deja trace/report descargable y que workflow sigue pasando con action actualizada.

### F-010 — La propuesta de arquitectura contenía una afirmación desactualizada sobre .env.example

- **Ubicación:** `docs/architecture/architecture-decisions.md`, sección “Auditoría del scaffold”.
- **Evidencia en main auditada:** el texto indicaba que `.env.example` estaba ausente, pero el archivo existe en la raíz y enumera `NODE_ENV`, `API_HOST`, `API_PORT`, `WEB_PORT` y `VITE_API_BASE_URL`.
- **Problema:** contradicción documental verificable; la ausencia real es validación runtime centralizada, no la plantilla.
- **Consecuencia:** inventario incorrecto de configuración.
- **Impacto funcional:** ninguno directo.
- **Riesgo de seguridad:** puede generar documentación de configuración incompleta.
- **Prioridad/esfuerzo original:** P2; bajo.
- **Estado:** **corrección documental incluida en esta rama**: la propuesta ahora reconoce la plantilla existente y diferencia esa presencia de la validación Zod pendiente. La línea base auditada de `main` no cambia hasta que se integre PR #5.
- **Tests necesarios:** revisión de la afirmación contra el árbol y sincronización futura de la plantilla con el schema runtime.

## P3 — conveniencia

### F-011 — Paquete database no participa aún en scripts de verificación

- **Ubicación:** `packages/database/package.json`.
- **Evidencia:** declara Drizzle, TypeScript y Vitest, pero no define scripts `typecheck` ni `test`; no hay fuente TypeScript ni tests DB en el árbol actual.
- **Problema:** el paquete no tiene todavía un contrato de verificación propio.
- **Consecuencia:** al agregar schema/adapters habrá que incorporarlo a la suite raíz.
- **Impacto funcional:** ninguno en el scaffold actual.
- **Riesgo de seguridad:** indirecto si futuras fuentes de persistencia quedan fuera de CI.
- **Prioridad/esfuerzo:** P3 hoy; medio cuando se implemente DB.
- **Dependencias:** spike y primer código de persistencia.
- **Propuesta:** agregar scripts y tests al introducir código real, no antes.
- **Tests necesarios:** typecheck y tests de integración con PostgreSQL real/desechable.

## Observaciones sin hallazgo

- `AGENTS.md` exige strict TypeScript, Zod en boundaries, backend-first authz, multi-tenancy defensivo y ledger inmutable.
- `tsconfig.base.json` activa `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns` y otras opciones útiles.
- `.gitignore` excluye `.env` y `.env.*`, con excepción explícita para `.env.example`.
- Workflow declara `permissions: contents: read`, usa `bun install --frozen-lockfile` y cancela ejecuciones obsoletas por ref.
- No se encontró evidencia de secretos en los archivos de configuración inspeccionados; esto no sustituye secret scanning del historial.
