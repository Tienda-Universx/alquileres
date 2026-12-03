# Authorization and tenant isolation

**Status:** Proposed security design.  
**Date:** 2026-12-03

## Authentication is not authorization

Better Auth verifies identity and manages sessions. A valid session establishes who is calling; it does not establish access to a requested organization, property, lease, party, financial record or document.

The server derives authorization context from the verified principal, requested organization selector, active membership, membership role capabilities, resource relationships and domain state. Client-supplied user IDs, owner/tenant flags, role names and permission decisions are never authority.

## Membership-scoped roles

Roles belong to a Membership, not globally to a User or Party. A user can be manager in Organization A, owner-party representative in B, and tenant in a particular lease in C. Role templates grant coarse capabilities; contextual policies still evaluate resource access.

| Role template      | Typical capabilities                                        | Scope restrictions                          |
| ------------------ | ----------------------------------------------------------- | ------------------------------------------- |
| Organization admin | manage organization, members and role assignments           | no bypass of legal/financial invariants     |
| Property manager   | manage assigned portfolio, mandates, leases and claims      | only assigned properties                    |
| Leasing agent      | draft and manage permitted contracts                        | no financial posting by default             |
| Finance operator   | record receipts, reconcile and prepare settlements          | posting/reversal may require stronger grant |
| Accountant/auditor | read scoped financial/audit records                         | read-only                                   |
| Owner portal       | view own property/lease statements and authorized documents | linked Party and property scope only        |
| Tenant portal      | view own lease, charges, receipts, claims and messages      | linked Party and lease scope only           |
| Support operator   | narrowly scoped support actions                             | time-limited break-glass, reason and audit  |

These are role templates, not hardcoded user types. The capability catalogue is controlled and versioned. Custom roles can be deferred until a concrete need appears.

## Policy evaluation

Use Better Auth RBAC for coarse permissions such as lease:read, lease:write, finance:payment:create, finance:journal:post and document:download. Application policies must additionally check:

1. verified authenticated principal;
2. active membership in requested organization;
3. required capability granted to that membership;
4. tenant-scoped resource lookup;
5. resource relationship (assignment, party link, mandate or contract role);
6. allowed domain state transition and approval requirements.

Default deny. Authorization belongs at application use-case boundaries. Hono middleware may resolve the trusted principal and candidate organization context but cannot replace resource-level policy. React guards are UX only.

## Request flow

```mermaid
flowchart TD
 A[HTTP request] --> B[Verify Better Auth session]
 B --> C[Resolve principal]
 C --> D[Read organization selector]
 D --> E[Resolve active membership]
 E -->|missing or revoked| X[Deny]
 E --> F[Load resource scoped by organization]
 F --> G[Check capability, relationship and state]
 G -->|deny| X
 G -->|allow| H[Execute use case in tenant transaction]
 H --> I[Persist mutation and audit atomically]
 I --> J[Return safe DTO]
```

An organization ID in a URL/header is only a selector. Revalidate it against current membership on every protected use case; do not trust a previously selected organization cached in a client token.

## Defense in depth

- Tenant-owned rows carry organization_id and composite tenant-aware foreign keys.
- PostgreSQL RLS uses transaction-local organization context established only after membership verification.
- Application DB role cannot bypass RLS; context is cleared by transaction boundaries and safe under connection pooling.
- Background jobs carry tenant plus actor/service identity and revalidate scope when executed.
- Cache keys, object-storage keys, search indexes, exports and async messages include tenant scope.
- Missing tenant context fails closed.
- R2 download/upload authorization checks the document and its business subject before issuing short-lived object-specific URLs.

Never fetch a tenant-owned resource by UUID alone. Apply this to nested IDs, batch requests, filters, exports, webhooks and signed URLs. Return safe, consistent errors that do not reveal another tenant's resource existence.

## Sensitive actions and audit

Require stronger capabilities and possibly dual approval for administrator assignment/revocation, signed-contract amendments, journal posting/reversals, owner settlements, sensitive exports, party identity linking and support break-glass. Record actor, organization, action, target, time, correlation, reason/approval and outcome. Do not record credentials, payment secrets or document bodies.

## Required authorization tests

| Case                                        | Expected result                     |
| ------------------------------------------- | ----------------------------------- |
| Anonymous request                           | deny                                |
| Authenticated without membership            | deny                                |
| Suspended/revoked membership                | deny                                |
| Active membership without capability        | deny                                |
| Resource ID from another organization       | deny without existence leak         |
| Same organization but unrelated party/lease | deny                                |
| Correct party relationship and capability   | allow                               |
| Manager outside assigned property scope     | deny                                |
| Revoked party-user link                     | deny                                |
| Role revoked after session issuance         | deny after server-side revalidation |
| Stale background job                        | deny or safely cancel               |
| R2 key from another tenant                  | deny                                |
| Batch request mixing tenant IDs             | reject/isolate safely; never leak   |

## Open decisions

Better Auth RBAC plugin/schema compatibility; exact capability vocabulary; custom roles in MVP; dual-control thresholds; support break-glass approvers; organization switching and session invalidation; RLS context variable and DB role after driver/pool spike.
