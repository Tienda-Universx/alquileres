# Domain model

**Estado:** Propuesta revisada; no implementada.  
**Fecha:** 2026-12-03

## 1. Principios

- Una cuenta autenticada no es una persona jurídica ni un rol inmobiliario.
- Propietario, arrendador, inquilino, garante, representante y administrador son capacidades o relaciones contextuales, no tipos mutuamente excluyentes de usuario.
- Cada organización opera un espacio de trabajo inmobiliario aislado. Una propiedad puede tener titulares legales distintos de la organización que la administra.
- Los contratos y hechos financieros conservan su historia; no se reescriben para reflejar cambios posteriores.
- Empezar con un monolito modular. El dominio no depende de Hono, Better Auth, Drizzle, PostgreSQL, Bun, React ni Cloudflare.

## 2. Identidad, persona y organización

### User

Cuenta de autenticación administrada por Better Auth: credenciales, sesiones y sujeto estable. La aplicación puede mantener un perfil mínimo referenciado por el identificador de Better Auth, pero no duplica credenciales ni sesiones.

### Party

Actor legal o comercial representado dentro de una organización. Tiene tipo `natural_person` o `legal_entity`; puede existir sin cuenta. Los datos personales y de identificación se mantienen por tenant y con acceso restringido. No se crea un directorio global enumerable de personas.

Una persona o empresa puede tener registros Party locales distintos en organizaciones distintas. La correspondencia entre ellos no se infiere por nombre/documento y no concede acceso cruzado. Una futura función de identidad federada requiere consentimiento, verificación, propósito y reglas de privacidad explícitas.

### Membership

Vincula User con Organization. Define estado y roles/permisos operativos de esa organización. Es independiente de Party. Ser representante de una empresa, titular de un inmueble o inquilino no crea por sí solo una Membership.

### Representación y vinculación de cuenta

- `PartyRepresentation`: Party persona representante → Party entidad representada, con alcance, vigencia y evidencia.
- `PartyUserLink`: asocia User con Party local tras verificación. Puede haber varios usuarios vinculados a una entidad y un usuario vinculado a diferentes Party. Revocarla no borra la Party ni sus contratos.
- `PartyPortalGrant`: concesión separada, explícita, temporal y revocable que habilita a un PartyUserLink a consultar/realizar acciones concretas sobre una propiedad, unidad o contrato. La relación de cuenta por sí sola no autoriza acceso. No crea Membership ni permisos operativos generales.
- Una representación legal es un hecho de dominio con vigencia y evidencia; un enlace de cuenta solo prueba asociación de acceso. No son intercambiables.

Una misma persona puede ser Party arrendadora en un contrato y Party inquilina en otro, incluso en organizaciones distintas, sin cambiar su User ni asignarse un tipo global.

## 3. Propiedades, titularidad y administración

### Property y Unit

En la primera versión, Property es un expediente operativo perteneciente a una única Organization (tenant), con una o más Unit. No es un registro global visible a todos. La dirección, identificadores, estado operativo y relaciones de trabajo quedan dentro de ese tenant.

### Titularidad

`PropertyInterest` relaciona Property con una Party local y un tipo de interés (por ejemplo, titularidad declarada), vigencia, porcentaje opcional, evidencia y estado de verificación. Admite múltiples cotitulares. Los porcentajes no se interpretan como conclusión legal ni se fuerzan a sumar 100% hasta definir cómo registrar usufructo, nuda propiedad, indivisión u otros derechos con asesoramiento jurídico.

La Party del titular es una representación local del actor legal; no implica que esa organización sea propietaria ni que tenga acceso al tenant donde ese actor tenga otros expedientes.

### Mandato de administración

`ManagementMandate` es un acuerdo explícito entre una Party mandante (o conjunto de titulares según validación legal) y la Organization administradora. Registra alcance granular (publicar, negociar, firmar, cobrar, gestionar gastos, etc.), inmueble/unidades, vigencia, evidencia, revocación y actor que lo registró. El sistema no infiere facultades a partir de la titularidad, de un rol de usuario ni de la mera Membership.

La Organization que administra mantiene el Property workspace tenant-scoped. El mandato autoriza operaciones dentro de ese workspace; no abre automáticamente datos de otras organizaciones.

### Cambio de administrador

El cambio de administradora no transfiere automáticamente todo el tenant ni habilita lectura cruzada:

1. Se registra el fin/revocación del mandato anterior y se conserva su historial.
2. La nueva organización crea su propio expediente Property y Party locales, con un paquete de transferencia explícitamente autorizado.
3. Se conservan referencias de procedencia al expediente anterior, manifiesto de documentos y hashes; los datos personales se transfieren solo con base y alcance autorizados.
4. Contratos activos, depósitos, cobros pendientes y obligaciones no se mueven automáticamente. Su cesión, novación, administración delegada o continuidad exige decisión legal/operativa explícita y registro de quién responde por cada período.
5. La organización anterior conserva sus registros históricos sujetos a retención; la nueva no obtiene acceso directo a ellos.

**Decisión de MVP:** un Property workspace tiene una sola Organization administradora a la vez. Co-administración simultánea entre tenants queda fuera del MVP. Si se necesita, debe diseñarse como delegación de capacidades limitada y auditada, no como compartir el tenant completo.

## 4. Alquileres y contratos

`LeaseContract` es un agregado de una Organization y una Unit de su expediente. Contiene condiciones comerciales, moneda, fechas, regla de vencimiento y estado. Los importes se representan con decimal exacto y moneda explícita.

`ContractParty` admite varios roles y participantes: arrendador(es), inquilino(s), co-inquilino(s), garante(s), representante(s), testigo(s) u otros roles definidos. Incluye la Party que actúa, la Party representada opcional, capacidad/rol, vigencia y evidencia de autoridad. Un participante con rol arrendador debe estar respaldado por titularidad o autoridad contractual/mandato vigente según la política aprobada; el vínculo se valida al ejecutar y conserva la evidencia usada. El garante no se convierte automáticamente en inquilino ni deudor de cada cargo.

Un contrato puede tener varios inquilinos y varios titulares/arrendadores. La responsabilidad económica de cada participante no se deduce del rol; debe estar expresada en los términos contractuales validados.

### Versiones, firmas y ciclo de vida

- Cada borrador puede editarse hasta su ejecución.
- Cada versión ejecutada conserva snapshot canónico, hash, fecha efectiva, firmantes/capacidad, evidencia de firma y artefacto documental inmutable.
- Una modificación posterior crea una enmienda/version nueva; nunca altera el snapshot firmado.
- Renovación puede ser nuevo contrato o enmienda según jurisdicción y decisión del producto; se conserva el vínculo con el contrato precedente.
- Terminación, rescisión, vencimiento, entrega y avisos se registran como eventos con fecha efectiva, actor, evidencia y motivo; no se borran versiones anteriores.
- La firma electrónica, notificación válida, formalidades, garantías, depósitos y efectos de terminación requieren validación legal por jurisdicción.

## 5. Finanzas, documentos y operaciones

El contexto Finance gestiona cargos, pagos, asignaciones, depósitos, reembolsos, gastos, asientos, liquidaciones y saldos derivados. Los movimientos contabilizados son inmutables y separados por moneda. Ver `financial-domain.md`.

Los portales externos usan PartyPortalGrant para acceso mínimo a los recursos autorizados, sin Membership interna. Los documentos tienen metadata tenant-scoped y versiones inmutables. La autorización se evalúa sobre el sujeto de negocio antes de emitir URL temporal de R2. Claims/incidencias, mensajes y notificaciones tienen política explícita de participantes y eventos históricos. Auditoría captura actor humano/servicio, tenant, acción, objetivo, tiempo, correlación y motivo seguro.

## 6. Relaciones conceptuales

```mermaid
erDiagram
  USER ||--o{ MEMBERSHIP : joins
  ORGANIZATION ||--o{ MEMBERSHIP : contains
  ORGANIZATION ||--o{ PARTY : scopes
  PARTY ||--o{ PARTY_REPRESENTATION : represents
  PARTY ||--o{ PARTY_USER_LINK : linked_account
  USER ||--o{ PARTY_USER_LINK : linked_to
  ORGANIZATION ||--o{ PROPERTY : operates
  PROPERTY ||--o{ UNIT : contains
  PROPERTY ||--o{ PROPERTY_INTEREST : has
  PARTY ||--o{ PROPERTY_INTEREST : holds
  ORGANIZATION ||--o{ MANAGEMENT_MANDATE : grants_workspace
  PARTY ||--o{ MANAGEMENT_MANDATE : mandates
  UNIT ||--o{ LEASE_CONTRACT : leased
  LEASE_CONTRACT ||--o{ CONTRACT_PARTY : parties
  PARTY ||--o{ CONTRACT_PARTY : participates
  LEASE_CONTRACT ||--o{ CONTRACT_VERSION : versions
  LEASE_CONTRACT ||--o{ CHARGE : creates
  PAYMENT ||--o{ PAYMENT_ALLOCATION : allocates
  CHARGE ||--o{ PAYMENT_ALLOCATION : paid_by
  JOURNAL_ENTRY ||--|{ JOURNAL_LINE : contains
```

Las relaciones tenant-owned incluyen `organization_id` en claves y FKs. El diagrama es conceptual, no DDL.

## 7. Invariantes y escenarios

- Membership activa se vuelve a comprobar en cada caso de uso.
- Un Property workspace tiene un tenant propietario operativo; no se comparte implícitamente.
- Titularidad y mandato son relaciones distintas, temporales y auditadas.
- Un cambio de mandato no altera retroactivamente contratos ni movimientos.
- Party puede existir sin User; PartyUserLink no concede Membership.
- ContractVersion ejecutada no se modifica; enmiendas agregan versiones.
- Un pago parcial deja saldo abierto; un anticipo no aplicado permanece como crédito no aplicado.
- Reversos y ajustes financieros son nuevos eventos vinculados al original.
- Un usuario de organización A no puede consultar UUIDs de organización B, ni por API, batch, exportación, caché, búsqueda, R2 o job.

Escenarios de prueba: dos copropietarios y una empresa administradora; mandato revocado y nueva administradora; User vinculado a Party distinta en dos tenants; dos inquilinos, garante y representante; modificación firmada; pago parcial y anticipo; job atrasado tras revocar Membership.

## 8. Decisiones pendientes

Jurisdicción y forma de acreditar titularidad/representación; porcentajes y derechos reales; facultades del mandato y revocación; coadministración; continuidad/cesión contractual al cambiar administrador; firma y avisos; privacidad, retención, exportación y borrado; responsabilidades de co-inquilinos/garantes.
