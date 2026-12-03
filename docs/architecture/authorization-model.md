# Authorization and tenant isolation

**Estado:** Propuesta revisada.  
**Fecha:** 2026-12-03

## 1. Autenticación, identidad y permisos

Better Auth valida credenciales y sesiones. La sesión identifica un User; no otorga acceso automático a una Organization, Party, Property, Lease, documento o movimiento financiero.

- Membership es el vínculo activo User–Organization.
- Roles se asignan a Membership y representan capacidades operativas dentro de esa organización.
- Party y PartyUserLink representan actores legales y una asociación verificada de cuenta; no son roles RBAC ni Membership.
- PartyRepresentation registra que una Party representa a otra, con alcance y vigencia; requiere evidencia y no equivale a que un User tenga sesión.
- PartyPortalGrant concede acceso externo mínimo a recursos explícitos mediante PartyUserLink; no crea Membership ni permisos de gestión.
- La autoridad para administrar una propiedad deriva de ManagementMandate vigente y de las capacidades de la Membership que ejecuta la operación.

## 2. Evaluación de políticas

Cada caso de uso protegido debe:

Para usuarios externos sin Membership, aplicar un flujo separado: validar PartyUserLink verificado, PartyPortalGrant vigente, recurso exacto incluido en el alcance, capability concedida y estado del contrato/relación. No crear Membership implícita para propietarios, inquilinos o garantes.

1. Verificar sesión y obtener el principal desde Better Auth.
2. Resolver la Organization solicitada como selector no confiable.
3. Consultar Membership vigente desde el backend y comprobar su estado actual.
4. Verificar la capability de la Membership.
5. Cargar el recurso usando organization_id + id, nunca UUID aislado.
6. Comprobar relación con Party/Property/Lease, asignación, mandato, representación y estado de negocio.
7. Ejecutar transición permitida y persistir auditoría en la misma transacción cuando sea mutación.

Default deny. Los nombres de roles enviados por el navegador, claims de tenant obsoletos y campos owner/tenant suministrados por cliente no son autoridad. React route guards son UX únicamente.

## 3. Roles como plantillas de capabilities

| Plantilla                | Capacidades habituales                                | Límites                                              |
| ------------------------ | ----------------------------------------------------- | ---------------------------------------------------- |
| Organization owner/admin | administrar membresías, configuración y cartera       | no elude límites legales ni aprobación financiera    |
| Property manager         | administrar propiedades asignadas y mandatos          | solo alcance y vigencia del mandato                  |
| Leasing operator         | preparar anuncios y contratos                         | no firma ni contabiliza por defecto                  |
| Finance operator         | registrar pagos, conciliar, preparar liquidaciones    | posting/reversal con grants separados                |
| Auditor                  | leer registros financieros/auditoría autorizados      | sin mutaciones                                       |
| Owner/tenant portal      | acceso a recursos concretos por PartyPortalGrant      | no es Membership ni rol interno; sin acceso global   |
| Support                  | soporte excepcional acotado                           | break-glass temporal, motivo, aprobación y auditoría |

Son plantillas de configuración, no tipos de User. No introducir roles globales de propietario/inquilino. Roles custom pueden esperar a necesidades reales.

## 4. Aislamiento de datos

- Toda fila tenant-owned incluye organization_id y FKs compuestas con la misma columna.
- Todas las consultas, joins, agregaciones, batch, exports, búsquedas y paginación filtran tenant.
- RLS protege en profundidad; tenant context se establece transaccionalmente tras validar Membership. Runtime DB role no es owner ni BYPASSRLS.
- FORCE ROW LEVEL SECURITY y separación de roles deben evaluarse en el diseño SQL final.
- Un ID de otra organización produce respuesta indistinguible de no encontrado cuando corresponde; no revelar existencia.
- No hay acceso directo entre tenants por PartyUserLink, coincidencia de identificador, mandato ni URL. Solo PartyPortalGrant dentro de la organización que mantiene el recurso concede acceso externo acotado; no se propaga a otra organización.
- Cambio de administradora utiliza transferencia autorizada de datos, no una lectura cross-tenant.
- Las APIs de almacenamiento verifican permiso sobre el documento y su sujeto antes de emitir URL corta; las URLs ya emitidas no pueden revocarse de forma fiable y deben tener TTL mínimo.

## 5. Procesos asíncronos y webhooks

Un job contiene tenant, actor iniciador o identidad de servicio, tipo de acción, recurso, correlation/idempotency key y contexto mínimo; nunca se basa únicamente en un permiso copiado al encolarse. Al ejecutarse, vuelve a validar tenant, estado del recurso, membership/mandato y autorización delegada. Los jobs obsoletos se cancelan o pasan a revisión.

Webhooks verifican firma, proveedor, evento único y relación con la cuenta/tenant esperada. No aceptar tenant_id arbitrario del payload. Inbox/outbox transaccional evita duplicados y pérdida de eventos.

## 6. RLS y amenazas

RLS no reemplaza autorización de dominio. Un pool mal configurado puede reutilizar contexto de otra solicitud; usar SET LOCAL dentro de transacción y probar limpieza/rollback. El runtime no puede cambiar libremente de tenant fuera del contexto autorizado. SQL injection sigue siendo riesgo crítico: parametrizar queries, reducir privilegios y no permitir SQL arbitrario.

Documentos: object keys opacos; nunca usar un UUID adivinable como autorización. Caches, logs, analytics, indexadores y URLs firmadas deben preservar tenant scope. Evitar que logs expongan documentos, identificadores legales o tokens.

## 7. Matriz de pruebas negativas

| Escenario                                     | Resultado esperado                        |
| --------------------------------------------- | ----------------------------------------- |
| Anónimo / sin Membership                      | deny                                      |
| Membership suspendida/revocada                | deny inmediatamente                       |
| Capability ausente                            | deny                                      |
| UUID de otro tenant                           | deny sin confirmar existencia             |
| Misma organización, Party no relacionada      | deny                                      |
| Mandato expirado/revocado                     | deny operación delegada                   |
| PartyUserLink revocado                        | deny acceso del usuario a esa Party       |
| Sin PartyPortalGrant o grant fuera de alcance | deny portal externo                       |
| Representación expirada                       | deny acción en nombre de representado     |
| Rol revocado tras crear sesión                | deny tras revalidación                    |
| Job en cola antes de revocación               | revalidar y cancelar/denegar              |
| URL/R2 object key de otro tenant              | deny antes de emitir URL                  |
| Batch con IDs de tenants mezclados            | rechazar o aislar sin filtración          |
| Reutilización de conexión DB                  | no conservar tenant previo                |
| Transferencia de expediente incompleta        | no habilitar acceso parcial no autorizado |

## 8. Decisiones pendientes

Plugin/esquema RBAC exacto de Better Auth; invalidación de sesiones al revocar Membership; vocabulario de capabilities; doble aprobación; break-glass; RLS y pool tras ADR 0002; identidad de jobs; política de transferencia y TTL de URLs.
