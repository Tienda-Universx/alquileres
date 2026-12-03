# Database design proposal

**Estado:** Modelo lógico revisado; no ejecutable.  
**Fecha:** 2026-12-03

No se crean tablas, schema Drizzle, conexiones ni migraciones en este PR.

## 1. Convenciones

- PostgreSQL es el destino; Drizzle queda condicionado al spike de compatibilidad de ADR 0002.
- UUIDs como identificadores opacos. Cada fila tenant-owned incluye `organization_id NOT NULL`.
- Toda entidad tenant-owned expone `UNIQUE (organization_id, id)`; FKs entre filas tenant-owned incluyen ese mismo organization_id.
- Las tablas globales se limitan a catálogos no sensibles. Identidades legales y datos de contacto permanecen tenant-locales.
- `timestamptz` para instantes, `date` para fechas civiles y zona IANA explícita para reglas de vencimiento.
- Dinero en NUMERIC/decimal, nunca float; API serializa strings decimales y moneda ISO 4217. UYU y USD son libros separados.
- Fechas efectivas y vigencias usan intervalos semiabiertos [from,to) para evitar ambigüedad en el instante de transición.
- No se asume que un CHECK simple pueda validar invariantes entre varias filas.

## 2. Identidad y tenancy

| Tabla propuesta          | Campos/constraints principales                                                                                             |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| auth_subjects (opcional) | id local, auth_provider, auth_subject UNIQUE, status; solo si el modelo Better Auth no puede ser referenciado directamente |
| organizations            | id, name, slug UNIQUE normalizado, status, timezone                                                                        |
| memberships              | id, organization_id, user_id/auth_subject, status, joined_at, revoked_at; UNIQUE (organization_id,user_id)                 |
| roles / permissions      | catálogo de capacidades; roles globales versionados o tenant-scoped según política                                         |
| membership_roles         | organization_id, membership_id, role_id; FKs compuestas                                                                    |
| parties                  | id, organization_id, kind natural_person/legal_entity, display_name, legal_name, encrypted identifiers, status             |
| party_contacts           | id, organization_id, party_id, kind, encrypted_value, verified_at                                                          |
| party_user_links         | id, organization_id, party_id, user_id, verified_at, revoked_at; no concede Membership                                     |
| party_portal_grants      | id, organization_id, party_user_link_id, resource_type/id, capabilities, valid_from/to, revoked_at; scope mínimo           |
| party_representations    | id, organization_id, representative_party_id, represented_party_id, scope, valid_from/to, evidence_document_id             |

No dupliques credenciales Better Auth. La tabla de usuarios de autenticación puede ser fuente de identidad si su integración y ciclo de vida quedan definidos; de lo contrario, guardar solo el subject externo.

## 3. Portfolio y administración

| Tabla propuesta     | Campos/constraints principales                                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| properties          | id, organization_id, code, address, status; UNIQUE (organization_id,code)                                                                   |
| units               | id, organization_id, property_id, code, status; FK (organization_id,property_id)                                                            |
| property_interests  | id, organization_id, property_id, party_id, interest_type, share NUMERIC nullable, valid_from/to, evidence_document_id, verification_status |
| management_mandates | id, organization_id, property_id, mandating_party_id, scope, valid_from/to, revoked_at, evidence_document_id, status                        |
| property_transfers  | id, organization_id, property_id, previous_external_reference, destination_org_reference, manifest_hash, approved_by, transferred_at        |

Un `management_mandate` pertenece al tenant administrador y referencia una Party local que actúa como mandante. No crea FK hacia la Party de otro tenant. `property_transfers` documenta una transferencia autorizada de información entre expedientes, no una FK cross-tenant ni acceso directo al tenant anterior. La nueva organización crea su propio Property y sus Party locales. Se debe definir qué datos/documentos se pueden transferir y con qué base.

La titularidad múltiple se representa con varias filas property_interests. No imponer suma de porcentajes = 100 hasta definir categorías de derechos y reglas legales. La vigencia se valida en servicio/transacción; exclusion constraints pueden añadirse tras precisar semántica.

## 4. Leasing

| Tabla propuesta     | Campos/constraints principales                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| lease_contracts     | id, organization_id, unit_id, contract_number, lifecycle_status, starts_on, ends_on, rent_amount NUMERIC, currency, timezone                                       |
| contract_parties    | id, organization_id, contract_id, party_id, role, represented_party_id nullable, valid_from/to, liability_terms_reference                                          |
| contract_versions   | id, organization_id, contract_id, version, effective_on, canonical_terms, content_hash, execution_status, created_by; UNIQUE (organization_id,contract_id,version) |
| contract_signatures | id, organization_id, contract_version_id, signer_party_id, represented_party_id, capacity, signed_at, evidence_document_version_id, provider_reference             |
| contract_events     | id, organization_id, contract_id, event_type, effective_at, actor, reason, evidence_document_id, metadata                                                          |

Contrato, partes, versión, firmantes y documentos tienen FKs tenant-aware. Validar que los roles arrendador estén respaldados por PropertyInterest/ManagementMandate o autoridad aprobada y registrar la evidencia efectiva; no derivar facultades del nombre del rol. No asumir que la persona que firma lo hace en nombre propio: registrar capacidad y representado. Las versiones ejecutadas y su evidencia son append-only. Renovaciones/enmiendas se vinculan con el contrato origen y preservan el anterior.

## 5. Finanzas

| Tabla propuesta                | Campos/constraints principales                                                                                         |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| financial_accounts             | id, organization_id, code, type, currency, optional party_id/lease_id                                                  |
| charges                        | id, organization_id, lease_id, source_type/id, due_on, amount, currency, status, idempotency_key                       |
| payments                       | id, organization_id, payer_party_id, received_at, amount, currency, provider_reference, status                         |
| payment_events                 | id, organization_id, payment_id, provider_event_id, event_type, payload_hash, received_at; UNIQUE por proveedor/evento |
| payment_allocations            | id, organization_id, payment_id, charge_id, amount, currency, status, reversal_of_id                                   |
| deposits                       | id, organization_id, lease_id, payer_party_id, amount, currency, status, custody_reference                             |
| refunds                        | id, organization_id, payment_id, amount, currency, provider_reference, status, idempotency_key                         |
| journal_entries                | id, organization_id, entry_number, currency, status, source_type/id, idempotency_key, reversal_of_id, posted_at        |
| journal_lines                  | id, organization_id, journal_entry_id, account_id, side, amount, currency                                              |
| expenses                       | id, organization_id, property_id, supplier_party_id, category, amount, currency, incurred_on, evidence_document_id     |
| settlements / settlement_lines | id, organization_id, party_id, period, currency, status, policy_version, posted_entry_id; detalle por fuentes          |
| financial_adjustments          | id, organization_id, original_entry_id, replacement_entry_id, reason, approved_by                                      |

Las restricciones detalladas están en `financial-domain.md`. Un depósito en efectivo se modela separado de renta/cargo y su clasificación contable depende de custodia y obligaciones aplicables. Garantías no dinerarias requieren otro modelo de instrumento/evidencia; no se representan como dinero recibido.

## 6. Documentos, incidencias y auditoría

| Tabla propuesta              | Campos/constraints principales                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| documents                    | id, organization_id, subject_type/id, classification, status, created_by                                                  |
| document_versions            | id, organization_id, document_id, version, object_key opaque, checksum, media_type, size_bytes, created_at                |
| claims / claim_events        | id, organization_id, property_id/unit_id/lease_id, reporter_party_id, assignee_membership_id, status; eventos append-only |
| conversations / messages     | id, organization_id, subject, sender_user_id/party_id, body, visibility policy                                            |
| notifications                | id, organization_id, recipient, channel, template, status, deduplication_key                                              |
| audit_events                 | id, organization_id, actor_type/id, action, target_type/id, occurred_at, correlation_id, reason, safe metadata            |
| outbox_events / inbox_events | id, organization_id, event_id unique, type, payload reference, status, attempts, processed_at                             |

Los documentos apuntan a un sujeto de negocio con FKs/relación polimórfica controlada; evitar referencias arbitrarias sin validar el tipo/tenant. Los object keys no contienen datos personales ni son URLs públicas. Outbox e inbox deben tener idempotencia.

## 7. Integridad tenant-aware

Ejemplo: `lease_contracts(organization_id, unit_id)` referencia `units(organization_id,id)`; `contract_parties(organization_id,party_id)` referencia `parties(organization_id,id)`. Aplicar patrón a todas las relaciones tenant-owned, incluyendo documentos, ledger, mensajes y auditoría.

Las tablas de catálogos globales no contienen datos de clientes. No usar FK de una fila tenant-owned a otra fila tenant-owned solo por UUID.

## 8. RLS y conexiones

- Activar RLS en todas las tablas tenant-owned; usar `FORCE ROW LEVEL SECURITY` donde corresponda.
- El rol runtime no debe ser owner de tablas ni tener BYPASSRLS; roles de migración/admin separados.
- Establecer tenant context con `SET LOCAL` dentro de cada transacción, después de autenticar y validar Membership. Ausencia de contexto = deny.
- Nunca dejar contexto de tenant en una sesión persistente del pool. Probar reutilización de conexiones y rollback.
- No confiar en RLS como única barrera: un parámetro de sesión mal establecido por un endpoint vulnerable puede exponer filas. Consultas y casos de uso siempre incluyen scope explícito y autorización contextual.
- Jobs y consumidores tienen identidad de servicio y tenant explícitos; revalidan estado, autorización delegada y versión de permisos antes de actuar.
- Cache, búsqueda, exportaciones, logs, analytics y R2 keys deben incorporar tenant scope.

## 9. Índices y restricciones

Índices iniciales: UNIQUE (organization_id, user_id) memberships; UNIQUE (organization_id, contract_number); (organization_id, unit_id, lifecycle_status, starts_on); (organization_id, status, due_on) charges; provider/event IDs e idempotency keys con unicidad adecuada; (organization_id, posted_at) journal; (organization_id, target_type, target_id, occurred_at) audit; UNIQUE (organization_id, document_id, version).

Índices GIN/trigram/geoespaciales solo tras medir consultas. La exclusión de contratos solapados debe esperar reglas de handover/renovación. Las reglas multi-row (balance contable, allocation <= receipt, suma de shares) se validan en operación transaccional y, cuando corresponda, constraint trigger/procedimiento.

## 10. Privacidad y ciclo de vida

Definir retención, legal hold, exportación y borrado antes de implementar. Cifrar identificadores y contactos sensibles; restringir descifrado por capability. Auditoría no copia secretos, documentos ni payloads de pagos. Acceso R2 requiere autorización del sujeto y URL de vida corta; una URL ya emitida es una capacidad bearer hasta expirar.

## 11. Pendientes

Integración Better Auth; driver/pool y semántica RLS; alcance y proceso de transferencias; derechos de propiedad y prueba documental; escala decimal/rounding; catálogo contable; retención y borrado; búsquedas sin filtración entre tenants.
