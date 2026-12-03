# Revisión de arquitectura

## Estado y fuentes

Rama `main`, commit `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`. Se contrastaron las decisiones aceptadas ADR 0001/0002, `docs/architecture/README.md`, `architecture-decisions.md`, `domain-model.md`, `authorization-model.md`, `database-design.md`, `financial-domain.md` y el código.

## Evaluación general

La arquitectura escrita es coherente como dirección: monolito modular, Clean Architecture, separación de aplicaciones, contratos explícitos y adaptadores en los bordes. El scaffold respeta parcialmente esas reglas, pero todavía no hay suficientes módulos para demostrar la arquitectura completa.

### Monorepo y límites

- Bun workspaces `apps/*` y `packages/*` están configurados en el root.
- Web y API tienen manifiestos, TypeScript configs y comandos independientes.
- Web importa el API client como workspace package; el API no importa la UI.
- No existe `apps/mobile`, de acuerdo con README y ADR 0001: es una aplicación futura.
- Los paquetes compartidos tienen exports explícitos. `packages/config` es la excepción práctica: exporta un preset que nadie consume.
- El paquete database declara Drizzle pero todavía no contiene implementación.

**Conclusión:** estructura inicial correcta; límites internos de dominio todavía no demostrados.

### Backend y Clean Architecture

Código actual:

- `apps/api/src/server.ts` es el adaptador de runtime Bun y llama a `app.fetch`.
- `apps/api/src/presentation/http/app.ts` crea Hono, configura CORS y registra health.
- `apps/api/src/application/health-check.ts` contiene una función pura.
- Domain e infrastructure contienen solo README.

El sentido de dependencias actual es correcto para health, pero no existen puertos, repositorios, casos de uso con dependencias, transacciones ni reglas de dominio. No es correcto afirmar que la Clean Architecture esté validada end-to-end.

**Recomendación:** cuando haya primer caso de uso, mantener el dominio independiente, definir ports en aplicación y hacer que infrastructure implemente esos ports. El handler Hono solo debe traducir HTTP y delegar; no introducir reglas ni consultas directas.

### Frontend

- `main.tsx` monta React StrictMode y falla explícitamente si falta `#root`.
- `App` contiene el estado del health-check, la llamada al cliente y el mapeo checking/online/offline.
- El estado y la UI están acoplados en el único componente, lo que es aceptable en el scaffold de una pantalla.
- El cleanup local `active` evita ejecutar setState cuando la promesa termina después del unmount.
- El test Vitest de main no renderiza React; solo comprueba el objeto API client.
- No hay router, estado global, formularios ni componentes de negocio.

No se recomienda extraer capas o gestores de estado ahora. Separar UI y lógica cuando aparezca una segunda pantalla o lógica reutilizable concreta.

### Paquetes y contratos

- `validations` contiene el schema de transporte health.
- `api-client` consume el schema y encapsula fetch.
- `shared` solo exporta `Result<T,E>`.
- No hay contratos de dominio, DTO de recursos ni OpenAPI.
- La propuesta D7 distingue correctamente schemas de transporte e invariantes de dominio; mantener esa separación.

### Coherencia con ADR

**ADR 0001 — aceptado:** Bun workspaces, web/API independientes, capas API, Hono Fetch-compatible y arranque Bun aislado están reflejados en código. La portabilidad a Workers no está demostrada por ejecutar Hono bajo Bun.

**ADR 0002 — aceptado, estrategia DB diferida:** el repositorio respeta la prohibición de seleccionar driver/pool/URL/schema/migrations antes del spike. No agregar `DATABASE_URL` ni código DB hasta aprobar la decisión resultante.

**architecture-decisions.md D1–D10:** documento explícitamente propuesto y no sustituto de ADR. La separación User/Membership/Party, Property/mandato, contratos versionados, ledger, authz contextual y capacidades documentales son decisiones de diseño a ratificar por mantenedores; no hay implementación.

## Riesgos de escalabilidad futuros

1. **Tenancy en el borde de persistencia:** si el contexto de organización no se establece transaccionalmente, el pooling puede filtrar contexto entre solicitudes.
2. **Consultas cross-tenant:** UUID opaco no sustituye scope por organization_id, FKs compuestas y RLS.
3. **Autorización superficial:** un rol global owner/tenant no representa memberships múltiples ni relaciones legales.
4. **Acoplamiento ORM:** importar Drizzle desde dominio impediría sustituir driver/adaptador y probar invariantes sin infraestructura.
5. **Ledger:** modelar saldo como campo editable o mezclar monedas rompería la inmutabilidad propuesta.
6. **Documentos:** URL firmada es bearer mientras vive; debe ser corta, acotada y emitida tras autorizar el sujeto.
7. **Jobs/webhooks:** requieren idempotencia y revalidación de contexto al ejecutar.

## Recomendación arquitectónica

Conservar monolito modular. No crear microservicios, event bus general ni framework interno prematuramente. Primero cerrar runtime/DB y límites de autorización. Introducir cada módulo verticalmente con sus invariantes, tests y observabilidad. Mantener los paquetes shared pequeños y neutrales.
