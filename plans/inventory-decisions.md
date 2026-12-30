# Codex decisions and delivery order

31 December 2026 · [Master plan](master.md) · [Active phase](current.md)

The 30 answers below describe the product direction. Start with a small USG
workflow. An officer can photograph a delivery during an event and finish
encoding later. The officer should not need to configure roles, calendars,
document routing or a procurement process to save the evidence. Later options
do not open new phases or authorize production changes.

## Inventory and circulation

| Decision | First useful behavior | Extension or boundary |
|---|---|---|
| 01 · USG first | One inventory owned by USG. Offices and committees share it. | Scope records and uniqueness to the owner. A borrowing organization acquires no access to another inventory. |
| 02 · Preserve classification | Keep the original category text, quantity, location, acquisition date, supplier, cost, warranty, photo and New, Good, Fair, Poor, Damaged conditions. | Preserve original IDs and usage values as source evidence. Tracking method is independent of category. |
| 03 · Borrower identity | Record name, applicable student number, unit and necessary contact details at checkout. | Reuse verified profiles later. Optional Workspace verification never grants staff access. |
| 04 · Acknowledgment | Record the exact handoff, quantities, condition, due date, parties, method, time and terms version. Give separate release and return receipts, including partial returns. | Support authenticated QR confirmation, on-screen signature, email confirmation and signed paper. Sending an email alone proves no acceptance. Preserve the original. |
| 05 · Borrowing parties | Support individuals, organizations with representatives and internal USG use. Always identify the physical recipient. | Record requester, represented organization, approver, releasing officer and recipient separately. |
| 06 · Approval | Apply the current authorized policy to a request and save the policy version and decisions. | Configure direct checkout or multiple approvals by category, value, quantity, duration, use and borrower type. Exclude self-approval. |
| 07 · Reservations | Calendar, time windows, cancellation, quantities, conflict checks and conversion to loan. Lock competing allocations. Deduct stock only at release. | Allow later waitlists, priorities, recurrence, deadlines and unclaimed expiry. |
| 08 · Hybrid tracking | Keep quantity tracking by default. Tag verified individual units with optional serial and barcode or QR. | Kits reference real components without adding stock. Inspect and return parts separately. Kit rollout timing remains open. |
| 09 · Locations | Keep quick text entry, support nested places and split quantities. A transfer records actor, time, reason and balanced movements. | Check that moving five units between rooms changes total holdings by zero. |
| 10 · Reconciliation | Capture expected and observed quantities separately, reason, evidence and approval. Post a linked adjustment. | Support scheduled counts, independent recounts, investigation and configurable approvals. |
| 11 · Property incidents | Record damage, missing items, inspection and unavailable status. Assess responsibility separately. | Track repairs, warranties, recovery, replacement, reimbursement, condemnation and approved disposal with history. |
| 12 · Reporting | Retain CSVs and the signed Supplies Count Sheet. Select the reporting period and freeze signed totals. | Add operational and turnover reports, templates, signatories, scheduling, approval, PDF and Excel exports, versioned audits and evidence bundles. |

## Governance and access

| Decision | Rule |
|---|---|
| 13 · Succession | Academic calendars, administrations, appointments and turnovers have independent dates and revisions. Support acting officers, vacancies, overlapping transitions, resignations and disputed handoffs. Transfer custody on documented acceptance. Carry unresolved cases forward. Never reset stock annually. |
| 14 · Authority | Configure who proposes, approves, extends, revokes and finalizes each operation. Record the authorizer, reason and effective dates. |
| 15 · Continuity | Ordinary roles expire on schedule. Only a documented official postponement may extend existing duties. Require affected appointments, authorization, evidence and a bounded extension. Calendar edits and delayed turnover confer no extension. Revocation still wins. |
| 16 · Concurrent roles | Give each appointment its own dates and scope. Enforce conflicts across all appointments held by the same person. Another role cannot approve one's own request, adjustment or elevation. |
| 17 · Positions | Model offices, departments, committees, positions, incumbents, acting appointments and historical structures separately from permissions. Use approved defaults and reviewed exceptions. |
| 18 · Technical staff | Individual technical appointments are independent of elections. Allow reviewed permanent maintainers and finite developers or consultants. No implicit operational approvals, certification or stock rights. Title undecided. The present SQL permits infinity only for superadmin. Preserve that constraint until separate technical authority is designed. |
| 19 · Borrower service | Begin with assisted checkout and guest receipts. Add a separate portal for personal loans, reservations, renewals, cancellations, incidents, return scheduling, representatives, clearance, receipts and disputes. |
| 20 · Catalog | Default to internal. Configure public, university, restricted, internal and confidential audiences. Publish only safe fields. Eligibility is a separate decision. |
| 21 · Eligibility | Version limits and restrictions by borrower, organization, equipment, quantity, value and duration. Support reviewed exceptions, suspensions, appeals, restoration and clearance. A report alone cannot assign liability. |

## Acquisition, evidence and continuity

| Decision | Rule |
|---|---|
| 22 · Procurement | Support planned requests, consolidation, quotes, suppliers, orders, approvals, partial delivery, inspection, discrepancies and acceptance. Allow retrospective recording of actual purchases. Link required approvals, funding, warranty and liquidation references. Keep disbursement external. |
| 23 · Donations and entrusted property | Initially capture source, donor or sponsor, items, estimates, date, recipient, evidence, ownership, return obligations and printable acknowledgment. Defer dedicated directories and complex conditions. |
| 24 · Costs | Capture the receipt and actual items, with multiple group or detail photos. Save incomplete drafts and flag missing evidence. Encode costs later, distinguish paid cost, estimates, repairs and replacement values. Keep unknowns distinct from zero. Defer depreciation. Retrospective consumption remains undecided. |
| 25 · Notifications | Start with in-app and email notices for receipts, due dates, reservations, approvals, encoding and operational reminders. Allow configurable schedules and summaries, later push, then optional SMS or integrations with approved budget. |
| 26 · Evidence | Private searchable originals, separate derived versions, checksums, duplicate review, missing documents, access controls and reusable references. Keep governance routing in Binturong. |
| 27 · Privacy | Enforce actor, assignment, scope and purpose. Mask fields, redact exports, log sensitive access and downloads, constrain temporary disclosure and limit self-service to authorized records. |
| 28 · Lifecycle | Recoverable drafts, protected finalized records, correction history, administrative snapshots, holds, approved disposal, anonymization and tested recovery. Set periods from authorized policy. Preserve historical attribution when disabling access. |
| 29 · Integration | Start with common sign-in and authorized links to authoritative Binturong records. Keep independent sessions and grants. Later add scoped APIs, selective sync and retryable events with audit and outage handling. |
| 30 · Opening inventory | Start a fresh ledger with approved counts. Stage available exports privately as candidate records and historical evidence. Follow the [migration sequence](master.md#migration-and-recovery). |

## Proposed relationships

These supplement the [existing ERDs](master.md#entity-relationship-diagrams).
Names describe proposed records. Confirm keys at each phase. No tables below
are implied to exist by a diagram.

### Appointments and turnover

```mermaid
erDiagram
    organizations ||--o{ units : contains
    units ||--o{ positions : defines
    positions ||--o{ appointments : filled_by
    memberships ||--o{ appointments : holds
    administrations |o--o{ appointments : contextualizes
    appointments ||--o{ grants : authorizes
    roles ||--o{ grants : specifies
    postponements ||--|{ extensions : documents
    appointments ||--o{ extensions : receives
    appointments ||--o{ turnovers : outgoing
    appointments ||--o{ turnovers : incoming
    academic_periods |o--o{ report_versions : labels
    turnovers |o--o{ report_versions : documents
```

Preserve stable people independently of login deletion before writing ledger
references. Migrate existing grants with their original scopes and dates.
Compare effective permissions before switching readers. Check a postponed
officer, an expired officer and an unchanged technical appointment separately.

### Borrowing and physical stock

```mermaid
erDiagram
    borrowers ||--o{ requests : requests
    represented_groups |o--o{ requests : represented
    requests ||--o{ approvals : requires
    requests ||--o{ reservations : schedules
    requests ||--o{ loans : releases
    borrowers ||--o{ loans : receives
    loans ||--|{ loan_lines : contains
    items ||--o{ loan_lines : identifies
    loan_lines |o--o{ movements : accounts_for
    loans ||--o{ handoffs : documents
    handoffs ||--|{ handoff_lines : includes
    loan_lines ||--o{ handoff_lines : reconciles
    handoffs ||--o{ acknowledgments : records
    locations |o--o{ locations : parent
    locations ||--o{ balances : stores
    kits ||--|{ kit_parts : contains
    items ||--o{ kit_parts : specifies
    assets |o--o{ kit_parts : identifies_unit
```

Walk-ins can create a request without a reservation. Use one balance per
owner, item, stock unit and location. Check overlapping reservations and
kit parts against the same stock. One loan line may have multiple returns.
Reject a repeat return of the same asset. Group releases and returns into
separate handoffs so each receipt records exactly what changed.

### Acquisition and evidence

```mermaid
erDiagram
    purchase_orders |o--o{ intakes : fulfilled_by
    intakes ||--o{ intake_files : links
    evidence_files ||--o{ intake_files : documents
    evidence_files |o--o{ evidence_files : previous_version
    intakes ||--o{ lines : contains
    lines ||--|{ revisions : preserves
    revisions ||--o{ decisions : reviewed
    decisions |o--o| movements : approved_receipt
    count_sessions ||--o{ observations : records
    items ||--o{ observations : counted
    observations |o--o| movements : approved_adjustment
    items ||--o{ incidents : affects
    incidents ||--o{ service_records : resolves
```

Record file purpose per link, including receipt, actual items, label and
condition. Shared files stay private to each authorized use. An approved
receipt must match the line and exact revision. Enforce uniqueness per
line across revisions. Count discrepancies require independent approval
before adjustment. A report or incident alone never changes stock.

## Implementation order

1. **02** Isolated authentication and Storage checks passed. Manual migration history was reconciled. Keep existing access unchanged.
2. **03** Resolve actor retention and scoped appointments first. Then build item and location balances, ledger and atomic loan/return operations with synthetic stock. Preserve the existing inventory form and reports. Gate later kit support on component reconciliation.
3. **04–05** Capture both kinds of evidence, allow interrupted drafts, verify quantities and post once. Begin with simple acquisitions and donations. Ship manual review before extraction.
4. **06–07** Test assisted extraction, reminders and scoped links. Prioritize manual completion during outages. Add no paid dependency without approval.
5. **08–10** Rehearse export mapping, opening counts, recovery and officer pilot. Require sign-off for transition. Expand reservations, self-service, policy configuration, maintenance, turnover automation and integrations incrementally after the core paths work.
