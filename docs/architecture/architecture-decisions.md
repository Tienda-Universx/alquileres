# Architecture decisions for the rental domain

**Estado:** Propuesta consolidada para revisión; no reemplaza ADR 0001/0002.  
**Fecha:** 2026-12-03

## Decisiones

### D1. Monolito modular

Un deployment API y límites explícitos por contexto (Identity & Access, Parties, Portfolio, Leasing, Finance, Documents, Operations, Audit). Sin microservicios hasta que escala/equipos/aislamiento operativo lo justifiquen. Cada módulo posee invariantes y puertos; evitar acceso directo a tablas ajenas.

### D2. User, Membership y Party son conceptos distintos

Better Auth gestiona User/session. Membership otorga capacidades operativas por Organization. Party representa persona física o jurídica dentro de un tenant y puede no tener login. PartyRepresentation acredita representación entre Parties; PartyUserLink vincula una cuenta con una Party, sin otorgar Membership ni autoridad legal por sí sola. PartyPortalGrant concede acceso externo explícito a recursos concretos sin crear Membership.

Rechazado: enum global owner/tenant, tablas OwnerUser/TenantUser y directorio global de personas.

Los portales de propietarios/inquilinos no son roles de Membership: usan PartyPortalGrant con alcance mínimo y revocable. Así una contraparte externa no se convierte en miembro operativo del administrador.

### D3. Property workspace tenant-scoped; titularidad separada del mandato

Property pertenece a una Organization administradora y admite múltiples PropertyInterest hacia Parties locales. ManagementMandate registra la delegación de facultades y vigencia. No existe acceso automático entre tenants.

Cambio de administradora crea expediente nuevo en el tenant destino mediante transferencia autorizada y auditada. No mueve automáticamente contratos, obligaciones, depósitos ni documentos; continuidad requiere tratamiento explícito. Co-administración multi-tenant fuera del MVP.

Alternativas rechazadas: Property global enumerable, owner_user_id único, compartir tenant completo o permitir joins cross-tenant.

### D4. Contratos versionados y partes múltiples

LeaseContract tiene varios ContractParty con rol/capacidad y Party representada opcional. Firmas y snapshots ejecutados son inmutables; modificaciones crean nuevas versiones/enmiendas. Renovación como nuevo contrato o enmienda queda determinada por jurisdicción/producto. No inferir responsabilidad financiera solo por rol.

### D5. Ledger de doble partida e inmutable

Cada asiento posted balancea por moneda; UYU y USD son libros separados. Correcciones por reverso/ajuste; pagos, cargos, depósitos, anticipos, gastos y liquidaciones son conceptos separados. Rechazado: saldo editable, movimiento mutable, float, neteo implícito y tratar depósitos como renta.

### D6. Autorización contextual backend-first

Better Auth RBAC da capabilities gruesas; cada caso de uso verifica Membership actual, tenant, permiso, relación con recurso, mandato/representación y estado. FKs compuestas + RLS + scope explícito de consultas son defensa en profundidad. Jobs revalidan contexto al ejecutarse.

### D7. Contratos Zod en límites, invariantes en dominio

Compartir esquemas de transporte cuando web/API requieren consistencia; el dominio conserva value objects e invariantes independientes de Zod. DTO no es entidad de dominio.

### D8. API REST versionada

REST /api/v1 con OpenAPI como contrato de web, móvil e integraciones. No documentar endpoints inexistentes; autorización y auditoría centralizadas en backend.

### D9. PostgreSQL adapter condicionado

Mantener Hono Fetch-compatible y arranque Bun aislado. No seleccionar driver/pool hasta el spike ADR 0002. RLS, transacciones y SET LOCAL deben probarse con el pool/runtimes objetivo.

### D10. Documentos como capacidades acotadas

Metadata tenant-scoped, versiones inmutables, object keys opacos. Autorizar sobre sujeto antes de emitir URL corta; URL emitida es bearer hasta expirar. Upload en cuarentena/escaneo y retención requieren diseño operativo.

## Riesgos y mitigaciones

| Riesgo                                   | Mitigación propuesta                                    |
| ---------------------------------------- | ------------------------------------------------------- |
| IDOR / ID cross-tenant                   | scope explícito, FKs compuestas, RLS, pruebas negativas |
| Pool reusa tenant context                | SET LOCAL transaccional, rollback y tests de reuso      |
| Cambio de administrador filtra historial | expediente destino separado y transferencia explícita   |
| Mandato vencido pero job sigue activo    | revalidar al ejecutar                                   |
| User/Party confundidos                   | separación de identidad, asociación y representación    |
| Edición de contrato firmado              | snapshots/hash y versiones inmutables                   |
| Doble contabilización                    | idempotencia, inbox/outbox y transacciones              |
| URL R2 compartida                        | TTL mínimo, alcance objeto y autorización previa        |
| Regla local incorrecta                   | revisión legal/contable antes de habilitar              |

## Auditoría del scaffold: correcciones futuras, no incluidas

1. **.env.example y validación runtime:** la plantilla `.env.example` ya existe y enumera `NODE_ENV`, `API_HOST`, `API_PORT`, `WEB_PORT` y `VITE_API_BASE_URL`. Mantenerla sincronizada con el contrato de configuración cuando se implemente; la ausencia real es la validación runtime centralizada con Zod, no la plantilla. No incluir secretos.
2. **TypeScript config duplicada:** comparar opciones efectivas y elegir una única fuente de verdad o presets por paquete; migrar sin alterar strictness.
3. **packages/config sin uso:** decidir si es dueño de presets compartidos y consumirlo realmente, o retirarlo en un PR separado si no aporta valor. No mantener abstracción muerta.
4. **CORS localhost:** mover allowlist por entorno a configuración validada; producción debe declarar orígenes exactos, métodos/headers mínimos y credentials coherentes. No usar wildcard con cookies.
5. **Env validation ausente:** crear schema Zod server-only por aplicación, separar variables públicas Vite de secretos server, fail-fast sin imprimir valores; .env.example acompaña ese contrato.
6. **Pruebas multi-tenant ausentes:** añadir test DB desechable para FKs compuestas, RLS, falta/limpieza de tenant context, IDOR, joins, batch, jobs, cache y R2; probar tenant A/B y roles revocados. No sustituir con mocks solamente.

Estas correcciones son tareas independientes y no deben mezclarse con esta propuesta documental.

## Decisiones que requieren intervención antes de implementar

- Países/jurisdicciones iniciales y validación legal de titularidad, representación, mandatos, firma, notificaciones, garantías, depósitos, renovación, terminación y cesión.
- Criterios para copropiedad, porcentajes/derechos y evidencia aceptada.
- Modelo comercial: tipos de organización, coadministración y transferencias.
- Better Auth schema/plugin/RBAC, linking de cuentas y revocación de sesiones.
- Driver PostgreSQL, pool, runtime y diseño RLS tras spike ADR 0002.
- Plan de cuentas, reconocimiento de fondos, depósitos, anticipos, FX, impuestos, fees, mora, reembolsos, gastos y liquidaciones con contador.
- Retención, privacidad, consentimiento, exportación y borrado.
- Aprobación dual, break-glass y segregación de funciones.
- Requisitos móviles de sesiones/offline y búsqueda.

## Orden sugerido después de aprobación

1. Resolver runtime/DB/Auth y controles de tenancy.
2. Implementar tests negativos de aislamiento antes de CRUD.
3. Implementar Party, PropertyInterest y ManagementMandate.
4. Implementar Lease, participantes, versiones y evidencias.
5. Validar plan contable y luego ledger/charges/payments en vertical slice.
6. Documentos, incidencias, comunicaciones y notificaciones.
7. OpenAPI + Zod en límites y clientes web/móvil.
8. E2E de flujos reales.

La propuesta no significa que ninguna de estas capacidades esté implementada.
