# Financial domain: payments and immutable ledger

**Status:** Proposed; no accounting workflows are implemented.  
**Date:** 2026-12-03

## Invariants

- Posted financial history is immutable.
- All amounts are exact decimal values with explicit ISO 4217 currency.
- UYU and USD are independent; never silently compare, sum, net or convert them.
- Payment ingestion, allocation, posting, reversal and audit are idempotent and transactional.
- Balances derive from posted journal entries or rigorously maintained transactional projections.
- Every movement is scoped to an organization, actor/service and business source.
- Do not invent tax, legal, accounting, fee or deposit rules.

## Concepts

- **Charge:** obligation due under a lease or approved expense/adjustment.
- **Payment:** receipt of funds, possibly pending provider confirmation.
- **Allocation:** applies some or all of a payment to one or more charges.
- **Journal entry:** posted balanced accounting event with debit/credit lines.
- **Reversal:** new entry offsetting a previous posted entry and referencing it.
- **Adjustment:** new entry correcting amount/classification while preserving the original.
- **Expense:** cost with supplier, category, evidence and allocation policy.
- **Settlement:** period snapshot of amounts due to/from a party, including traceable source lines.

## Currency and precision

Persist money using PostgreSQL NUMERIC and decimal arithmetic, never JavaScript binary floating-point number. Serialize API amounts as decimal strings (e.g. "12500.00") plus currency. Define permitted scale, minor-unit precision and rounding mode per currency and payment provider. Internal precision may exceed settlement precision, but posting validates the applicable policy.

A currency conversion, if introduced, is a distinct event containing source/target amounts, rate, source, effective timestamp and rounding policy. Original entries remain unchanged.

## Journal model

Each journal entry uses exactly one currency and at least two positive-amount lines. Debits equal credits in that currency. Example (illustrative account mapping only):

| Account           | Side   |    Amount | Currency |
| ----------------- | ------ | --------: | -------- |
| Cash / clearing   | Debit  | 12,500.00 | UYU      |
| Tenant receivable | Credit | 12,500.00 | UYU      |

Lifecycle: draft → validated → posted. Application DB roles cannot UPDATE/DELETE posted entries or lines. A correction creates a linked reversal, then a corrected entry, preserving source references, reason and audit trail. Partial reversals require explicit policy and may not exceed the unreversed original amount.

## Charges and due dates

Generate charges deterministically from approved lease terms. A unique source/idempotency key prevents rerun duplication. Due dates are civil dates in the contract/organization timezone, not UTC timestamps plus 24-hour durations.

Define month-end, leap-year, weekend, holiday, grace-period and timezone-change behavior before implementing recurrence. A lease amendment must not rewrite posted historic charges. Corrections use credit/debit adjustments.

## Payments and allocation

Possible provider lifecycle: initiated → pending → confirmed → posted, or failed/cancelled/reversed. Actual states depend on selected payment rails. Verify webhook signatures, validate payloads, deduplicate provider event IDs, and reconcile amount, currency and merchant reference before posting.

Enforce organization-scoped idempotency keys and unique provider references. A payment may allocate across charges; a charge may receive multiple payments. Enforce allocated total ≤ confirmed receipt less valid prior allocations/reversals, and require payment/charge/allocation currency equality. Allocation, journal and audit writes are atomic. Unallocated balance is explicit. Corrections reverse/compensate rather than edit.

Prevent concurrent over-allocation with row locks in deterministic order or optimistic/serializable concurrency and bounded retry. Do not assume overpayments, refunds, chargebacks, cash, escrow or fees until product/provider policy is defined.

## Balances, expenses and settlements

Ledger is source of truth. A balance projection is allowed only if updated in the same transaction as posting, rebuildable from journal, periodically reconciled and not directly editable. A balance always has one organization, account and currency.

Expenses link supplier, property/unit, category, incurred date, currency and evidence. Allocation may be direct, percentage, area, unit count or another approved basis; do not choose without product review.

A settlement is a versioned calculation snapshot for a period, party and currency. Drafts may be recalculated; posted settlements are immutable. Later corrections create linked settlement adjustments and journal entries. Never net UYU and USD.

## Transaction and event boundary

A posting transaction should authorize actor/tenant, validate source and idempotency, lock/version-check affected rows, write journal and lines, update optional projection, append audit and outbox event, then commit. External provider calls must not be held inside long database transactions. Use inbox/outbox deduplication and retry policies for asynchronous delivery.

## Edge cases

- Duplicate webhook: return prior result; do not post twice.
- Partial rent payment: allocate confirmed amount; remainder remains open.
- USD receipt against UYU charge: reject unless an explicit conversion operation exists.
- Concurrent payment attempts: prevent over-allocation with transaction control.
- Mid-month rent amendment: require approved proration rule; block rather than invent it.
- Month-end due date: apply explicit recurrence policy (last day vs clamp).
- Posted settlement correction: create linked adjustment, never rewrite snapshot.
- Partial reversal: cap at unreversed original balance.

## Required tests

Unit: decimal precision, rounding, currency mismatch, schedule edge dates, balanced journal, reversal bounds, settlement calculation.

Integration: transaction rollback, idempotency, duplicate webhook concurrency, over-allocation prevention, tenant isolation, RLS context cleanup, audit atomicity, projection rebuild/reconciliation.

## Decisions requiring accounting/product/legal review

Chart of accounts; deposits/guarantees/prepaid rent; fees/refunds/chargebacks/cash; FX policy and source; due-date/proration rules; expense categories/allocation; settlement period/approval/payout; financial evidence retention.
