# Codex shared contracts · development design

On 29 December 2026 the project owner approved this direction for development.
These are target responsibilities. No institutional deployment, paid service,
new account or production data access is authorized by this decision.

## Environment and recovery decisions

The spending ceiling for **each service is zero additional paid spend**.
Stop at a quota or unavailable free tier. Use local fixtures until separately
approved. The names below designate environments to configure, not existing
resources. Use distinct secrets, origins, clients and data in each environment.

- **codex-dev** runs locally with synthetic fixtures. Use simulated identities
  until an isolated Google test client is available.
- **codex-preview** uses a dedicated test origin, Google client, Supabase project
  and private bucket, with synthetic data only. No production credentials.
- **codex-usg** is reserved for institutional production. PalSU-USG controls
  access, releases and backups. Confirm named custodians before provisioning.
  Reject missing configuration rather than falling back to the legacy project.

| Area and callers | Choice and alternative considered | Institutional responsibility and restore check |
| --- | --- | --- |
| Sign-in for web and future mobile | Google Workspace with Supabase Auth. The Firebase popup alone lacks the selected [proof contract](workspace-sso.md). | Campus Workspace administrators manage identity. USG technical custodians back up configuration and identity mappings. Restore into isolation, invalidate sessions and retest denied accounts. |
| Inventory, transactions and reports | Supabase Postgres for atomic movements and row policies. Firestore remains the legacy source. | USG property custodian owns records. USG technical custodians restore an encrypted database snapshot and reconcile per-item balances, actor links and open loans. |
| Evidence capture and review | Private Supabase Storage with scoped reads. Public image URLs cannot enforce reviewer permissions. | USG property custodian owns originals. USG technical custodians back up objects separately with a checksum manifest. Restore every referenced file, compare hashes and verify cross-organization denial. |
| Next.js web and API | Local Node and an isolated Vercel preview when eligible. Defer production hosting and avoid inherited Firebase App Hosting configuration. | USG technical custodians retain a reviewed Git revision and protected configuration inventory. Redeploy in isolation and check the callback origin, denied requests and backend selection. |
| Advisor and future intake workers | Local deterministic fixtures for contract tests. Defer hosted inference and production model choice until privacy, cost and accuracy reviews. | USG property custodian owns review criteria. Technical custodians preserve versioned fixtures and model settings. Replay expected outputs and demonstrate manual intake during an outage. |

Rehearse under the [transition checklist](provider-transition.md). Do not combine
a restored opening balance with a second replay of its historical movements.

## Shared request and permission rules

All callers use the same operations. Resolve the actor, active term, organization
and grants from the verified session on every call. Check resource ownership on
the server and enforce row and storage policies. Reject unassigned, expired,
disabled and cross-organization requests. Membership administrators grant roles
within their organization and cannot approve their own elevation. Technical
administration alone confers no stock authority.

Each request supplies organization, resource ID or draft ID, action and input.
Mutations also carry an operation ID and expected revision, zero for creation.
Record actor, effective scope, timestamp, resource, action, reason and outcome.
After rechecking access, return the original result on an identical retry.
Reject reuse with different input or a different principal. Reject stale revisions
on new writes. A failed transaction leaves no partial movement or balance change.

| Operation | Required grant and input | Success and failure rule |
| --- | --- | --- |
| Submit | Contributor, private original, digest and draft ID | Confirm one intake after checksum verification. Interrupted mobile saves remain unsynced. |
| Read | Contributor's own draft, assigned reviewer, custodian within scope, or viewer/auditor for permitted reports | Return permitted fields only. Report access never grants original-file access. |
| Correct | Assigned reviewer, line, source reference, proposed value and reason | Append a revision. Preserve the original and invalidate old approval. Unknown remains distinct from zero. |
| Approve, hold or reject | Assigned human reviewer, exact line revision and decision | Save actor and decision. Require verified item, quantity and unit for approval. No stock movement yet. |
| Post receipt | Custodian, approved revision and stock unit | Atomically record one receipt per line, signed positive quantity and balance. Refuse duplicate posting even under a new operation ID. |
| Borrow or issue | Custodian, quantity, recipient, reason and asset IDs where applicable | Record a negative movement. Lock the balance and reject insufficient quantity or unavailable assets. |
| Return | Custodian, original loan, quantity and applicable asset IDs | Link a positive movement and reduce only that loan's outstanding quantity. Reject over-return and duplicate assets. |
| Adjust or dispose | Custodian, reason, approved change and affected items | Append an attributable adjustment or disposal. Reject missing approval or negative resulting stock. |
| Audit | Auditor, organization and date range | Return scoped movement and decision history. Deny all edits under the audit grant. |

No anonymous access. Mobile drafts never authorize disconnected posting.
Delegated jobs inherit only the intersection of the caller's active permissions
and the job's scope. A job may prepare a proposal. It cannot supply a human
decision. Recheck grants, cancellation and exact revision before any execution.

## Fixture review

The [phase cases](../plans/phase-01-contracts-plan.md) cover a retry after
upload interruption, a stale decision, an unknown conversion, a concurrent
return and a revoked job. Apply these additional checks to the same fixtures.

- Three verified boxes of twelve pens yield 36 units. An issue of five leaves
  31. A viewer requesting that issue must leave all 36 untouched.
- Two projectors on loan have distinct asset IDs. Returning one leaves one
  outstanding. Retrying that return cannot close the second loan.
- A draft suggestion to dispose of an item changes no quantity. A completed
  disposal must reconcile to its approver, custodian, reason and balance.

The [legacy types](../src/lib/types.ts) and [transaction form](../src/app/transactions/page.tsx)
record signed quantities and a related transaction ID. Quick return uses the
full borrowed quantity. The [reports](../src/app/reports/page.tsx) consume item
balances. Partial returns and atomic updates above are new acceptance criteria.
The [legacy rules](../firestore.rules) allow broad authenticated reads. Recheck
all denials independently before trusting the replacement.
