# Domain model

**Status:** Proposed for review. No domain implementation is included.  
**Date:** 2026-12-03

## Principles and boundaries

Authentication identity is not a business persona. Owner, tenant, guarantor and manager are contextual roles on legal/property/contract relationships, not mutually exclusive user types. Operational aggregates belong to one organization. Posted financial facts are immutable.

Start with a modular monolith in the API, divided into Identity & Access, Parties, Portfolio, Leasing, Finance, Documents, Operations and Audit contexts. Domain code remains independent of Hono, React, Better Auth, Drizzle, PostgreSQL, Bun and Cloudflare. Contexts communicate through explicit application interfaces; separate deployments are not justified yet.

## Identity, organization and party

- **User:** authenticated account. Better Auth owns credentials and sessions; the domain stores a stable subject reference and minimal application state.
- **Organization:** operating tenant and security boundary (e.g. property manager or owner organization).
- **Membership:** relation between User and Organization, with status and organization-specific role assignments. A user may have memberships in many organizations with different roles.
- **Party:** organization-local legal actor, either natural person or legal entity. It can exist without an account. A company can own property; a tenant can be represented before registering; one person can be owner in one lease and tenant in another.
- **Party-user link:** verified association between an account and an organization-local Party. It does not create organization membership or grant permissions. Multiple representatives may link to a company party; one user may link to several party records.

Do not create separate OwnerUser and TenantUser tables or a global enumerable person directory. Each organization keeps its own party representation to limit cross-tenant discovery and data leakage. Cross-organization identity matching requires a separate consent/privacy design.

## Portfolio

- **Property:** real-estate asset, address and stable identifiers.
- **Unit:** rentable subspace; a standalone asset can have one explicit unit rather than duplicating property records.
- **Property relationship:** time-bounded relationship between a Party and Property/Unit, such as legal ownership, usufruct or authorized contact.
- **Management mandate:** explicit, time-bounded authority to advertise, contract, collect or administer. Ownership does not imply management authority.
- **Property history:** status and relationship transitions are retained.

Support multiple co-owners, but exact ownership-share semantics and evidence requirements need legal/product review. A property is managed by one organization in the initial model. Joint management across organizations is an open decision, not a reason to weaken tenant scope.

## Leasing

A LeaseContract belongs to one Organization and one rentable Unit. It contains lifecycle state, term, rent amount/currency, due-date rule, guarantee/deposit terms, version and amendment history.

ContractParty links organization-local Parties with roles: landlord, tenant, co-tenant, guarantor, representative or witness. A guarantor is not implicitly a tenant. Multiple tenants and landlords are supported. A Party may have different roles across contracts.

Signed terms are preserved as immutable version snapshots. Changes create a ContractAmendment/ContractVersion with effective date, actor and audit event; do not overwrite the signed terms. Legal signature, notice, renewal, deposit and termination behavior require jurisdiction-specific decisions.

## Finance

Finance owns Charges, Payments, PaymentAllocations, FinancialAccounts, JournalEntries, JournalLines, Expenses and Settlements. Balances are derived from posted journal entries or transactionally maintained projections. Every journal entry balances per currency; UYU and USD are never implicitly combined. Reversals and adjustments are new linked entries.

## Documents, operations and audit

Document metadata is organization-scoped and subject to resource authorization before a short-lived R2 URL is issued. New file content creates a new immutable version.

Claims/incidents have reporter, affected property/unit/lease, assignee, status, priority and append-only events. Conversations/messages have organization context and participant visibility policies. Notifications are delivery intents, not business source-of-truth. AuditEvent captures actor, organization, action, target, timestamp, correlation and safe metadata.

## Conceptual relationships

```mermaid
erDiagram
  USER ||--o{ MEMBERSHIP : joins
  ORGANIZATION ||--o{ MEMBERSHIP : contains
  ORGANIZATION ||--o{ PARTY : scopes
  USER ||--o{ PARTY_USER_LINK : links
  PARTY ||--o{ PARTY_USER_LINK : represents
  ORGANIZATION ||--o{ PROPERTY : manages
  PROPERTY ||--o{ UNIT : contains
  PARTY ||--o{ PROPERTY_RELATIONSHIP : relates
  PROPERTY ||--o{ PROPERTY_RELATIONSHIP : concerns
  UNIT ||--o{ LEASE_CONTRACT : leased_as
  ORGANIZATION ||--o{ LEASE_CONTRACT : scopes
  LEASE_CONTRACT ||--o{ CONTRACT_PARTY : has
  PARTY ||--o{ CONTRACT_PARTY : participates
  LEASE_CONTRACT ||--o{ CHARGE : generates
  PAYMENT ||--o{ PAYMENT_ALLOCATION : allocates
  CHARGE ||--o{ PAYMENT_ALLOCATION : receives
  JOURNAL_ENTRY ||--|{ JOURNAL_LINE : contains
  ORGANIZATION ||--o{ AUDIT_EVENT : records
```

This is a conceptual diagram. Persisted tenant-owned relationships must carry organization scope in keys and foreign keys.

## Lifecycles and invariants

- Membership: invited → active → suspended/revoked. Re-check membership server-side on every protected use case.
- Property relationship/mandate: pending → active → ended/revoked, with effective dates.
- Lease: draft → pending-signature → active → ended/terminated/expired. Only explicit use cases may perform transitions.
- Contract versions are monotonic and effective-dated.
- Charge/payment may be pending; posting is explicit and idempotent.
- Posted journal entries/lines cannot be updated or deleted by application roles.
- Claims and document versions preserve history.

## Scenarios

1. One account links to Party A in Organization X as property owner and Party B in Organization Y as tenant. Both relationships are valid and independent.
2. A company Party owns a property without a login; its authorized representative may later link an account.
3. A lease has two tenant parties and one guarantor. The guarantor is not automatically billed as tenant.
4. A manager in Agency A guesses a UUID from Agency B. Tenant-scoped lookup and policy deny access without revealing existence.
5. A signed lease receives a rent amendment. The old snapshot remains available; the new version has an effective date.
6. A payment allocation is wrong. The correction is represented by a reversal and a new allocation, not an edit.

## Decisions still required

Organization operating models; cross-organization property management; evidence and ownership shares; jurisdictional lease/deposit/guarantee/notice rules; multi-currency lease policy; payment rails and chargeback rules; expense allocation; settlement periods; retention and erasure obligations.
