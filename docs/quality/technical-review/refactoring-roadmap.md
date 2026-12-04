# Hoja de ruta incremental de refactorización

## Principios

- La auditoría se hizo sobre main SHA `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`.
- PR #4 continúa abierto y no se cuenta como integrado.
- No se ejecutó ninguna etapa de esta hoja de ruta.
- Preservar stack y ADR; ningún paso crea recursos cloud ni despliega.
- Cada etapa debe ser un PR pequeño, con tests y aceptación verificable.

## Etapa 0 — Cerrar gobierno y baseline

1. **Objetivo:** hacer exigibles los controles de integración y congelar una referencia de comportamiento.
2. **Problema:** main aparece sin branch protection en la API; la caracterización adicional está fuera de main.
3. **Archivos/áreas:** settings/rulesets de GitHub; revisión separada de PR #4. No cambiar su contenido desde esta etapa.
4. **Comportamiento a preservar:** comportamiento bootstrap actual.
5. **Tests existentes:** suite de main; PR #4 agrega caracterización ampliada en rama separada.
6. **Tests adicionales:** no aplica a código; validación de required checks y revisión.
7. **Riesgos:** bloquear merges legítimos si los checks se nombran mal.
8. **Aceptación:** PR obligatorio, review requerido, Quality/E2E como checks y force-push deshabilitado; PR #4 revisado y decidido por mantenedor.
9. **Verificaciones:** intentar integración de prueba sin checks en repositorio de prueba, no en main.
10. **Dependencias:** ninguna; es prerequisito de proceso.

## Etapa 1 — Configuración y errores de bootstrap

1. **Objetivo:** centralizar configuración runtime y respuestas de error seguras.
2. **Problema:** env leídas directamente, validación parcial de puertos y CORS local hard-coded.
3. **Archivos potenciales:** nuevos schemas bajo `packages/validations` o config server-only; `apps/api/src/server.ts`; `apps/web/vite.config.ts`; `apps/api/src/presentation/http/app.ts`; `.env.example`.
4. **Comportamiento a preservar:** defaults de desarrollo actuales, host 127.0.0.1, puerto API 3001 y WEB 5173, base URL local; health 200 y CORS de dev.
5. **Tests existentes:** health unitario, health Playwright.
6. **Tests adicionales:** env válida/inválida, puertos, URLs, origen permitido/denegado, preflight y que ningún secreto aparezca en bundle/log.
7. **Riesgos:** romper Codespaces/devcontainer o filtrar secreto con prefijo VITE.
8. **Aceptación:** parseo fail-fast, configuración tipada por runtime, CORS exacto por entorno, documentación consistente.
9. **Verificaciones:** format, lint, typecheck, Vitest, build, E2E y revisión del bundle.
10. **Dependencias:** Etapa 0; no requiere DB.

## Etapa 2 — Spike de conectividad y ADR de persistencia

1. **Objetivo:** resolver driver, pool, Hyperdrive y migraciones con evidencia.
2. **Problema:** ADR 0002 difiere conexión.
3. **Archivos potenciales:** branch de spike, `packages/database`, scripts y documentación ADR; manifests/lockfile solo en el spike aprobado.
4. **Comportamiento a preservar:** API sigue funcionando sin DB hasta decisión final.
5. **Tests existentes:** ninguno DB.
6. **Tests adicionales:** integración con PostgreSQL, transacciones, rollback, NUMERIC, fechas, prepared statements, TLS, timeouts, tenant context y pool reuse.
7. **Riesgos:** incompatibilidad de drivers, diferencias Bun/Workers, coste de Hyperdrive y semántica de transaction pooling.
8. **Aceptación:** resultados comparables reproducibles y ADR aprobado antes de cualquier conexión productiva.
9. **Verificaciones:** local PostgreSQL efímero; Workers local; entorno Hyperdrive de prueba solo con aprobación; métricas y fallos.
10. **Dependencias:** Etapa 0; Etapa 1 recomendable antes de agregar secretos.

## Etapa 3 — Autenticación, autorización y tenant harness

1. **Objetivo:** implementar identidad y controles antes de CRUD.
2. **Problema:** no existe authn/authz ni aislamiento.
3. **Archivos potenciales:** nuevos módulos Identity & Access, adapters Better Auth, middleware HTTP, policies de aplicación, migrations y tests.
4. **Comportamiento a preservar:** health público y sin dependencia de DB, salvo decisión expresa.
5. **Tests existentes:** ninguno de autorización.
6. **Tests adicionales:** sesión, expiración/revocación, membership, capability, default deny, dos tenants, IDOR, joins, batch, RLS, jobs y reuso de pool.
7. **Riesgos:** confundir User/Membership/Party, privilegios globales, contexto tenant filtrado y sesión obsoleta.
8. **Aceptación:** cada request obtiene principal del servidor; Membership y policy se revalidan; ninguna consulta tenant-owned corre sin scope; RLS defensivo.
9. **Verificaciones:** integración con PostgreSQL real/desechable y matriz negativa automatizada.
10. **Dependencias:** Etapa 2; decisiones de Better Auth y dominio aprobadas.

## Etapa 4 — Parties, organizaciones y cartera

1. **Objetivo:** vertical slice de Organization, Membership, Party, Property, Unit, PropertyInterest y ManagementMandate.
2. **Problema:** no hay dominio inmobiliario.
3. **Archivos potenciales:** módulos de dominio/aplicación/infraestructura/presentación y schema DB.
4. **Comportamiento a preservar:** ningún comportamiento de negocio actual; mantener health y bootstrap.
5. **Tests existentes:** solo scaffold.
6. **Tests adicionales:** invariantes de Party/representación, mandato y vigencia, copropiedad, scope y transferencia de expediente.
7. **Riesgos:** acceso cross-tenant, autoridad inferida por titularidad o rol, cambios de administrador.
8. **Aceptación:** recursos tenant-scoped, autorización por mandato, auditoría y tests negativos.
9. **Verificaciones:** unitarias, integración DB, contract tests y E2E.
10. **Dependencias:** Etapa 3 y validación legal de jurisdicción.

## Etapa 5 — Leasing y contratos versionados

1. **Objetivo:** contratos con partes múltiples, versiones, firmas y eventos.
2. **Problema:** no hay contratos ni lifecycle.
3. **Archivos potenciales:** módulo Leasing, schemas, API y UI.
4. **Comportamiento a preservar:** ninguna regla comercial asumida.
5. **Tests existentes:** ninguno.
6. **Tests adicionales:** partes múltiples, representación, vigencia, snapshot/hash firmado, enmiendas y renovaciones.
7. **Riesgos:** editar contrato ejecutado, inferir obligación por rol o aceptar firma sin autoridad.
8. **Aceptación:** versiones ejecutadas append-only y cambios como nueva versión/evento.
9. **Verificaciones:** unitarias, integración, autorización y E2E.
10. **Dependencias:** Etapas 3–4 y reglas jurídicas aprobadas.

## Etapa 6 — Finanzas y ledger

1. **Objetivo:** primer vertical slice contable con posting inmutable.
2. **Problema:** no hay pagos, cargos, asignaciones ni ledger.
3. **Archivos potenciales:** módulo Finance, migrations, policies y API.
4. **Comportamiento a preservar:** no existe saldo previo que migrar.
5. **Tests existentes:** ninguno financiero.
6. **Tests adicionales:** doble partida por moneda, NUMERIC, idempotencia, asignación parcial, reverso, concurrencia, rollback, depósitos y reembolsos.
7. **Riesgos:** doble contabilización, mezclar UYU/USD, editar movimientos posteados, error de reconocimiento.
8. **Aceptación:** saldo derivado, asiento balanceado, posted append-only, corrección compensatoria y audit en transacción.
9. **Verificaciones:** property-based/unit, DB integration, concurrencia y E2E financiero.
10. **Dependencias:** Etapas 2–5 y aprobación de contador/asesor local del plan de cuentas.

## Etapa 7 — Documentos, operaciones y notificaciones

1. **Objetivo:** documentos versionados, reclamos, notificaciones y comprobantes.
2. **Problema:** no existen capacidades operativas.
3. **Archivos potenciales:** módulos Documents/Operations, R2 adapter, jobs/outbox.
4. **Comportamiento a preservar:** sin almacenamiento actual.
5. **Tests existentes:** ninguno.
6. **Tests adicionales:** autorización de sujeto, URL TTL, aislamiento de objetos, upload quarantine, idempotencia y revalidación de jobs.
7. **Riesgos:** URLs bearer, exposición de documentos, eventos duplicados y retención indebida.
8. **Aceptación:** metadata tenant-scoped, object keys opacos, URLs cortas y auditadas.
9. **Verificaciones:** integración de storage en entorno de prueba, tests de seguridad y E2E.
10. **Dependencias:** Etapas 3–4 y política de privacidad/retención.

## Etapa 8 — API pública, móvil y endurecimiento de operación

1. **Objetivo:** contratos OpenAPI, cliente estable, futura app móvil y operación.
2. **Problema:** no hay OpenAPI, app mobile, telemetría ni procesos de soporte.
3. **Archivos potenciales:** OpenAPI, api-client, apps/mobile cuando se autorice, observabilidad y docs.
4. **Comportamiento a preservar:** contratos /api/v1 existentes.
5. **Tests existentes:** smoke E2E.
6. **Tests adicionales:** contract tests, auth/session móvil, compatibilidad de API y workflows completos.
7. **Riesgos:** drift de contrato, sesiones móviles, offline y exposición en logs.
8. **Aceptación:** OpenAPI refleja solo endpoints implementados; integraciones versionadas; telemetría sin PII.
9. **Verificaciones:** contract, integration, E2E y revisión de seguridad.
10. **Dependencias:** módulos de dominio implementados y aprobaciones de producto.

## Criterio de avance

No iniciar la etapa siguiente si fallan criterios de aceptación, tests de seguridad o integridad financiera de la etapa previa. Cada etapa debe tener PR propio, diff acotado, decisiones documentadas y verificación remota/local explícita.
