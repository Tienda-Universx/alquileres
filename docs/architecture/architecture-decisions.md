# Domain architecture decisions

**Status:** Consolidated proposal for review; supplements ADR 0001 and ADR 0002.  
**Date:** 2026-12-03

## 1. Modular monolith before microservices

**Decision:** One API deployment and one database initially, with explicit bounded contexts and application interfaces.

**Alternatives:** Microservice per context; one undifferentiated CRUD module.

**Reason:** Distributed transactions, service discovery, duplicated authorization and operational overhead are not justified by the current scaffold. Clear module boundaries preserve future extraction options.

**Consequence:** Modules own their invariants and persistence ports; cross-module access uses application contracts, not direct table coupling.

## 2. User identity is not owner/tenant persona

**Decision:** Separate authenticated User, Organization Membership and organization-local Party. Owner, tenant, guarantor and representative are contextual relationships.

**Alternatives:** One user_type enum; separate OwnerUser/TenantUser tables; global person directory.

**Reason:** One account may own one property and rent another; companies can own without login; tenants may be unregistered; legal entities can have multiple representatives. A global directory increases privacy and enumeration risk.

**Consequence:** Party-user links require verification and grant no membership. Cross-organization identity matching needs separate consent design.

## 3. Organization is the operational tenant

**Decision:** Each operational aggregate belongs to one organization. Revalidate membership per use case; use composite tenant-aware FKs and PostgreSQL RLS as defense in depth.

**Alternatives:** Middleware-only tenant checks; global resources plus ACL; one database per customer immediately.

**Reason:** Middleware-only checks can be bypassed through nested IDs, joins, jobs and storage. Composite FKs/RLS add independent controls; per-customer DB is operationally premature.

**Consequence:** One property is managed by one organization in the initial model. Cross-organization management requires an explicit sharing/mandate design.

## 4. Ownership differs from management authority

**Decision:** Ownership is a legal Party–Property relationship; management is a separate time-bounded mandate.

**Alternatives:** owner_user_id on Property; infer authority from membership.

**Reason:** Co-ownership, legal entities, delegated managers and ownership changes cannot be represented safely by one owner field or a login.

**Consequence:** Evidence, share semantics and mandate scope require legal/product review.

## 5. Contract parties and amendments are explicit

**Decision:** Lease is an organization-owned aggregate for a unit, with multiple ContractParty roles and immutable effective-dated versions.

**Alternatives:** one tenant_id/owner_id; mutate signed contract columns.

**Reason:** Co-tenants, guarantors, representatives and changing ownership are normal cases; signed terms must remain reconstructable.

**Consequence:** Signature, notice, deposit, renewal, termination and proration rules require jurisdiction-specific decisions.

## 6. Immutable double-entry ledger

**Decision:** Posted movements are balanced per currency and immutable. Corrections are linked reversals/adjustments. Use exact decimal/NUMERIC and decimal strings at API boundaries.

**Alternatives:** Mutable balance; editable transaction rows; float amounts; unbalanced signed movements.

**Reason:** Mutable history undermines auditability. Balanced entries, idempotency and transactions make correctness testable.

**Consequence:** Chart of accounts, account mapping, rounding, fees, deposits and settlements need accounting review. UYU and USD never net together.

## 7. Better Auth identity with domain authorization

**Decision:** Better Auth owns authentication/session lifecycle and RBAC primitives. Application use cases enforce active membership, tenant scope, resource relationship, mandate and domain state.

**Alternatives:** frontend-only roles; custom auth; global user roles.

**Reason:** Coarse role grants cannot express access to a specific lease, party, property or document.

**Consequence:** Validate exact Better Auth RBAC schema/plugin integration against the selected version before implementation.

## 8. Shared Zod contracts, independent domain rules

**Decision:** Share transport/input schemas where browser and API need identical structural validation. Keep domain invariants and value objects independent of Zod where practical.

**Alternatives:** frontend-only validation; import browser schemas into domain; duplicate request schemas.

**Reason:** Boundary validation should be consistent, while the domain must remain framework/library independent.

**Consequence:** Application use cases validate DTOs and construct domain values; invariants are enforced regardless of caller.

## 9. API-first REST

**Decision:** External clients use REST under /api/v1/ with OpenAPI. Web and future Expo mobile consume the same API contract.

**Alternatives:** browser-to-database access; web-only server actions.

**Reason:** A versioned API centralizes authorization/audit and supports independent mobile/integration clients.

**Consequence:** DTO compatibility and deprecation need policy. Do not document routes before implementation.

## 10. Defer PostgreSQL adapter selection

**Decision:** Keep Fetch-compatible Hono and isolate Bun startup. Choose driver/pooling only after the measured compatibility spike in ADR 0002.

**Alternatives:** assume Bun TCP driver works in Workers; select an untested provider now.

**Reason:** Runtime differences affect pooling, transactions, TLS and tenant context.

**Consequence:** Do not implement schema/migrations before recording spike results.

## 11. Authorization-first object storage

**Decision:** Store tenant-scoped metadata and immutable versioned opaque R2 object references. Authorize the subject before issuing short-lived object-specific URLs.

**Alternatives:** public bucket, client-controlled object keys, permanent URLs.

**Reason:** Signed URLs are bearer capabilities and must be short-lived and narrowly scoped.

**Consequence:** Upload scanning, type/size limits, retention and malware handling need operational design.

## Decisions needed before implementation

1. Organization types and property-management exclusivity.
2. Applicable jurisdictions and lease/deposit/guarantee/notice rules.
3. Better Auth RBAC integration and membership lifecycle.
4. PostgreSQL driver, pool and RLS implementation after spike.
5. Chart of accounts, payment rails, FX, fees, deposits, refunds and settlements.
6. Identity verification, legal evidence and consent.
7. Retention, privacy, export and erasure obligations.
8. Dual approval thresholds for finance/admin actions.
9. Mobile session and offline requirements.
10. Search requirements for parties, addresses, properties and documents.

## Suggested implementation order after approval

1. Resolve runtime/database and Better Auth integration.
2. Implement tenant context, membership policy and negative cross-tenant tests before business CRUD.
3. Implement Party and Portfolio relationships/mandates.
4. Implement Lease and versioning.
5. Implement and test ledger/charge/payment invariants before provider integration.
6. Add documents, claims, communications and notifications.
7. Publish OpenAPI and shared Zod contracts with real routes.
8. Add E2E workflows after vertical slices exist.

This proposal does not imply that any item is implemented.
