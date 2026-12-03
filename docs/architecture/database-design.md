# Database design proposal

**Status:** Logical proposal only; not executable DDL.  
**Date:** 2026-12-03

No tables, schema files, migrations or database connections are created by this proposal.

## Persistence conventions

- PostgreSQL is the target. Drizzle is the intended schema/query layer after the runtime/driver compatibility spike in ADR 0002.
- UUID primary keys; every tenant-owned table has non-null organization_id.
- Tenant-owned entities expose candidate key (organization_id, id). All foreign keys between tenant-owned entities include organization_id. This makes cross-tenant references structurally invalid.
- Use timestamptz for instants, date for civil due/effective dates, and an explicit IANA timezone for relevant organization/contract rules.
- Money uses NUMERIC/decimal, never float/double. Every monetary fact has ISO 4217 currency; initially UYU and USD. API amounts serialize as decimal strings.
- Prefer lifecycle state and append-only history over destructive deletion. Posted financial facts are immutable.

## Proposed tables

### Identity and tenancy

| Table                  | Key fields and constraints                                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| users                  | id, auth_subject unique, status, created_at; Better Auth remains credential/session authority                                                        |
| organizations          | id, name, normalized slug unique, status, timezone                                                                                                   |
| memberships            | id, organization_id, user_id, status, joined_at, revoked_at; unique (organization_id,user_id), indexes (user_id,status) and (organization_id,status) |
| role_definitions       | id, optional organization_id for platform templates, key, description; scoped unique key                                                             |
| membership_roles       | organization_id, membership_id, role_id; composite FKs and unique assignment                                                                         |
| permission_definitions | key, description; controlled capability catalogue                                                                                                    |
| role_permissions       | role_id, permission_key; unique pair                                                                                                                 |
| parties                | id, organization_id, kind, display_name, legal_name, encrypted legal identifier, status; organization-local legal actor                              |
| party_contacts         | id, organization_id, party_id, kind, encrypted value, verified_at; restricted access                                                                 |
| party_user_links       | id, organization_id, party_id, user_id, relationship, verified_at, revoked_at; verification/revocation audited                                       |

If Better Auth's user schema is used directly, users may instead be an application profile/subject mapping. Do not maintain duplicate credentials or sessions.

### Portfolio and leasing

| Table                  | Key fields and constraints                                                                                                                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| properties             | id, organization_id, code, address, status; unique (organization_id,code)                                                                             |
| units                  | id, organization_id, property_id, code, status; composite FK; unique (organization_id,property_id,code)                                               |
| property_relationships | id, organization_id, property_id, optional unit_id, party_id, type, valid_from/to, share; composite FKs and date checks                               |
| management_mandates    | id, organization_id, property_id, party_id, scope, valid_from/to, revoked_at                                                                          |
| lease_contracts        | id, organization_id, unit_id, contract_number, status, starts_on/ends_on, currency, rent_amount, version; unique contract number per org              |
| contract_parties       | id, organization_id, contract_id, party_id, role, valid_from/to; composite FKs; supports multiple parties                                             |
| contract_versions      | id, organization_id, contract_id, version, effective_on, terms_snapshot, document reference, created_by; unique (organization_id,contract_id,version) |
| contract_events        | id, organization_id, contract_id, event_type, occurred_at, actor_user_id, metadata; append-only                                                       |

An active lease overlap constraint for the same unit should be implemented only after rules for renewals, handovers and overlapping occupancy are defined. PostgreSQL exclusion constraints may be appropriate.

### Finance

| Table               | Key fields and constraints                                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| financial_accounts  | id, organization_id, account_code, type, currency, optional party_id/lease_id; unique code per org/currency                                               |
| charges             | id, organization_id, lease_id, source_type/id, due_on, amount, currency, status; positive amount and idempotent source                                    |
| payments            | id, organization_id, payer_party_id, received_at, amount, currency, provider_reference, idempotency_key, status; unique (organization_id,idempotency_key) |
| payment_allocations | id, organization_id, payment_id, charge_id, amount, currency, reversal_of_id; scoped FKs and same-currency policy                                         |
| journal_entries     | id, organization_id, entry_number, status, currency, source_type/id, posted_at, reversal_of_id, idempotency_key; unique sequence/idempotency constraints  |
| journal_lines       | id, organization_id, journal_entry_id, account_id, side, amount, currency; positive amount and same currency                                              |
| expenses            | id, organization_id, property_id, supplier_party_id, category, amount, currency, incurred_on, document_id                                                 |
| settlements         | id, organization_id, party_id, period_start/end, currency, status, policy_version, posted_journal_entry_id                                                |
| settlement_lines    | id, organization_id, settlement_id, source_type/id, amount, currency; immutable once posted                                                               |

Balanced-entry validation must happen at posting time across all lines, via a transaction-safe application operation and optionally a database trigger/procedure. Row-level CHECK constraints alone cannot validate a multi-line aggregate. Application DB roles must not update/delete posted rows.

### Documents, operations and audit

| Table             | Key fields and constraints                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| documents         | id, organization_id, subject_type/id, classification, status, created_by; metadata only                          |
| document_versions | id, organization_id, document_id, object_key, checksum, media_type, size_bytes, version; unique version          |
| claims            | id, organization_id, property_id, unit_id, lease_id, reporter_party_id, assignee_membership_id, status, priority |
| claim_events      | id, organization_id, claim_id, event_type, actor_user_id, occurred_at, metadata; append-only                     |
| conversations     | id, organization_id, subject_type/id, created_at                                                                 |
| messages          | id, organization_id, conversation_id, sender_user_id/party_id, body, created_at; participant visibility          |
| notifications     | id, organization_id, recipient_user_id, channel, template_key, status, deduplication_key; deduplication unique   |
| audit_events      | id, organization_id, actor_type/id, action, target_type/id, occurred_at, correlation_id, metadata; append-only   |

## Tenant integrity and RLS

For example, lease_contracts(organization_id,unit_id) references units(organization_id,id), and contract_parties(organization_id,party_id) references parties(organization_id,id). All tenant-owned foreign keys follow this pattern.

Enable PostgreSQL Row-Level Security on tenant-owned tables as defense in depth. Set tenant context transaction-locally only after resolving active membership from the authenticated principal. Use an application DB role that is neither table owner nor BYPASSRLS; keep migration/admin roles separate. Verify that connection pooling cannot leak context between transactions. Missing tenant context must fail closed.

RLS does not replace backend authorization. Composite keys prevent cross-tenant references but do not prove that a user may access a row. Queries, joins, aggregates, pagination, exports, caches, background jobs, search indexes and R2 keys must preserve tenant scope.

## Indexing

- Begin tenant-owned access indexes with organization_id.
- Membership: unique (organization_id,user_id), index (user_id,status).
- Contracts: unique (organization_id,contract_number), index (organization_id,unit_id,status,starts_on).
- Charges: (organization_id,status,due_on).
- Payments: unique idempotency key and provider reference where present.
- Journal: unique (organization_id,entry_number), index (organization_id,posted_at), and source lookup.
- Audit: (organization_id,occurred_at) and (organization_id,target_type,target_id).
- Documents: unique (organization_id,document_id,version); object keys opaque and tenant-scoped.

Add trigram, GIN or geospatial indexes only after query patterns justify them.

## Privacy and lifecycle

Define retention, legal hold, export and erasure policies before implementation. Encrypt sensitive identifiers and contacts; do not duplicate document contents or credentials into audit metadata. Authorize document access against its subject before issuing a short-lived R2 URL.

## Open decisions

Better Auth user-schema integration; PostgreSQL driver/pool after ADR 0002; RLS role/context implementation; cross-organization property management; legal identifier encryption/search; money scale and rounding per provider; chart of accounts and accounting policy.
