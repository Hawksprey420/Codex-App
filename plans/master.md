# Codex inventory architecture and delivery plan

**31 December 2026 · Project Tiniguiban Valley** · [Phase index](INDEX.md) · [Current work](current.md)

Phases 00 through 02 closed for development. See the [identity handoff](phase-02-handoff.md). The [ERDs](#entity-relationship-diagrams) restore the
missing design context after the [Phase 01 handoff](phase-01-handoff.md).
This supplement does not change the original approval or authorize a release.
The diagrams distinguish legacy records, local SQL and proposed relationships.

[Thirty product decisions, proposed ERDs and implementation order](inventory-decisions.md)

## The first useful delivery

An officer photographs the receipt and actual items, saves the draft and
returns to the event. A reviewer can finish the inventory later, even during an
AI outage. The original stays private. Only approved lines change stock.

Use one synthetic delivery throughout development. The receipt says three boxes
of black pens. A label says twelve pens per box. With both pieces of evidence,
propose 36 pens. Cover the label and leave the conversion unknown. Approve one
line, hold another and retry the approval after a lost response. The ledger must
show exactly one receipt for the approved line.

## What stays and what changes

The [legacy application](../package.json) uses Next.js, Firebase Authentication,
Firestore and Genkit. Preserve Daven Villar's upstream attribution and the
inventory history. Use Hawksprey420 for development and reviewed candidates for
PalSU-USG under the [release workflow](../docs/engineering-workflow.md).
Keep institutional evidence out of public forks and previews.

| Decision | Direction |
| --- | --- |
| Institutional identity | Google Workspace is confirmed. Use the [Binturong comparison and signed Google proof](../docs/workspace-sso.md) with separate Codex grants. |
| Data and sessions | Phase 01 selected Supabase Auth, Postgres and private Storage for development. Use local Node and an isolated Vercel preview when eligible. Production hosting and restore evidence remain open. |
| Application | Start with one Next.js application and a background worker. Web, mobile and agents call the same domain operations. |
| Automation | Allow scoped reads, analysis, drafts and preauthorized routine tasks. Require human approval for stock, custody and disposal. |
| Adjacent systems | Binturong retains governance records. Accounting remains separate. Share authorized references instead of copying entire receipts across systems. |

Follow the [shared contracts](../docs/shared-contracts.md) for ownership,
denials and recovery. Keep additional spend at zero. If an isolated preview
is unavailable, use synthetic local fixtures. The narrowly authorized Phase 02
production sign-in and first grant do not authorize preview access or migration
replay. Both manual versions are recorded in production migration history.

## How a delivery moves through Codex

```mermaid
flowchart TD
    Web[Web or PWA] --> API[Authenticated domain operations]
    Mobile[Mobile capture] --> API
    Agent[Workflow engine] --> API
    API --> Inbox[Private originals and intake inbox]
    Inbox --> Queue[Durable processing jobs]
    Queue --> Worker[OCR, vision and catalog matching]
    Worker --> Draft[Versioned proposals]
    Inbox --> Review[Manual review]
    Draft --> Review
    Review --> Approval[Reviewer approves exact line revision]
    Approval --> Post[Custodian posts in one transaction]
    Post --> Ledger[Movements, balances and audit history]
```

1. **Capture.** Validate the upload, verify its checksum and link a private
   original to an intake. A local draft, a completed upload and a posted
   movement are distinct states. Recover incomplete uploads by operation ID.
2. **Prepare.** Derive previews and processing copies. Save source regions,
   extraction version and conflicting readings. Preserve reviewer edits across
   reruns. Permit manual transcription from the moment the original is available.
3. **Review.** Match a catalog item, quantity and stock unit. Hold uncertain
   conversions. Keep a reason and actor for corrections, rejection and approval.
   Any material edit invalidates approval of the old revision.
4. **Post.** Approval alone leaves stock unchanged. A custodian posts the
   approved revision. Recheck active membership and revision inside the write boundary.
   Record the movement, balance change and audit event in one transaction.
   Enforce a unique receipt per intake line. On retry return the prior result.
   Test two concurrent issuances against the last available unit and a failure
   between movement creation and balance update.
5. **Account.** Track consumables by stock unit and equipment by asset ID.
   Ten projectors may share a catalog entry but require ten custody histories.
   Preserve loan and return links, condition, transfers and disposal. Correct
   balances with attributable adjustments. Reconcile reports against movements.

## Entity relationship diagrams

The December architecture discussion covered inventory, custody and evidence.
The 14 December proposal in `51c6782:docs/inventory-intake.md` on
`docs/inventory-intake` supplied the Firestore map (§2), intake design (§4)
and identity and field provenance (§8). The 29 December contracts supersede
its combined approval and posting step. The 31 December grant decision adds
one exception to finite appointments. Review the proposed keys before Phase 03.

### Legacy Firestore · migration source

```mermaid
erDiagram
    direction LR
    AUTH_UID ||--o| users : profile
    AUTH_UID ||--o| roles_admins : membership
    AUTH_UID ||--o| roles_inventory_officers : membership
    AUTH_UID ||--o| roles_viewers : membership
    AUTH_UID ||--o{ notifications : receives
    AUTH_UID ||--o{ transactions : performs
    items ||--o{ transactions : affects
    transactions |o--o{ transactions : return_of
    users {
        string uid PK
        string role
    }
    notifications {
        string id PK
        string userId FK
        boolean isRead
    }
    items {
        string id PK
        string name
        number quantity
        string location
        string photoUrl
    }
    transactions {
        string id PK
        string itemId FK
        string performedByUserId FK
        string relatedTransactionId FK
        string transactionType
        number quantityAffected
    }
```

These are logical references from the [collection map](../docs/backend.json),
[types](../src/lib/types.ts) and [rules](../firestore.rules). Role documents
control access. Preserve historical IDs even when an item is missing. A return
points to the original borrow. Keep legacy photos in the protected archive.

### Workspace identity · Phase 02 SQL

```mermaid
erDiagram
    auth_users ||--o| people : maps
    people ||--o{ memberships : holds
    auth_users ||--o{ auth_sessions : opens
    auth_sessions ||--o| proofs : binds
    people ||--o{ proofs : verifies
    people {
        uuid id PK
        uuid user_id FK, UK
        text google_subject UK
    }
    memberships {
        uuid person_id PK, FK
        text organization PK
        text role
        timestamptz starts_at
        timestamptz ends_at
        boolean disabled
    }
    proofs {
        uuid session_id PK, FK
        uuid person_id FK
        text organization
        text domain
        timestamptz expires_at
    }
    challenges {
        text binding PK
        timestamptz expires_at
    }
```

Selected columns from local migrations `202612290001` and `202612310001`.
The two auth entities represent Supabase Auth. Challenges precede sign-in.
A proof must match a live session, person and active organization membership.
Organization is text today. One row per person and organization holds one
current role. A null role is pending. Neither a pending request nor a null
end date grants access.

### Inventory and custody · proposed Phase 03

```mermaid
erDiagram
    people ||--o{ memberships : holds
    organizations ||--o{ memberships : scopes
    organizations ||--o{ items : owns
    categories ||--o{ items : classifies
    items ||--o{ balances : tracks
    items ||--o{ movements : affects
    people ||--o{ movements : performs
    movements |o--o{ movements : original_loan_or_correction
    items ||--o{ assets : identifies
    assets ||--o{ custody_records : has
    people ||--o{ custody_records : receives
    movements ||--o{ movement_assets : includes
    assets ||--o{ movement_assets : participates
    people ||--o{ identities : links
    people ||--o{ notifications : receives
```

Movements carry signed quantities and replace the proposal's transactions.
Keep the item, organization, stock unit, actor, operation ID, reason and time.
Reconcile each balance to its opening count and movements. Record loan
recipient and due date. Link each partial return to its loan and exact assets.
Preserve custody transfers, condition, maintenance and disposal history.

Before creating ledger foreign keys, resolve a retention conflict. The current
Auth user deletion cascades to people, memberships and proofs. Historical
actors and grant history must survive account removal. Test removal against
a prior movement and review. Decide how to preserve stable people and unique
issuer/subject mappings, including Firebase UIDs, before importing records.

### Evidence and review · proposed Phases 04–07

```mermaid
erDiagram
    organizations ||--o{ intakes : scopes
    people ||--o{ intakes : captures
    intakes ||--o{ intake_files : links
    evidence_files ||--o{ intake_files : documents
    evidence_files ||--o{ runs : feeds
    intakes ||--o{ lines : contains
    lines ||--|{ revisions : preserves
    runs ||--o{ proposals : produces
    lines ||--o{ proposals : compares
    proposals ||--o{ field_sources : cites
    revisions ||--o{ decisions : receives
    people ||--o{ decisions : reviews
    decisions ||--o{ field_choices : records
    field_sources |o--o{ field_choices : supports
    lines |o--o| movements : receipt
    decisions |o--o| movements : approved_receipt
    items ||--o{ movements : affects
```

- Preserve multiple originals per intake. Flag missing receipt or item evidence. Record immutable
  object key, media type, size and checksum. Reconcile interrupted uploads.
  Flag duplicate evidence for review. A shelf count cannot prove delivery.
- Keep stable line IDs across reruns. Manual lines need no run. Preserve the
  engine version, source region, extracted text, proposed fields and reviewer
  edits separately. Link approved descriptions to their field decisions and
  exact product sources. Keep unverified variants pending.
- Bind a decision to (line ID, revision), reviewer, reason and time. Require
  confirmed item, quantity and stock unit. Link the receipt to that approval
  and enforce one receipt per line across all revisions and operation IDs.
  Other movements need no intake. Correct posted errors by linked adjustment.
- Test the [Phase 01 cases](phase-01-contracts-plan.md) against these links.
  A stale approval posts nothing. Retrying a posted three-box delivery leaves
  one +36 receipt. Returning one of two projectors twice leaves one on loan.

## Identity and authorization

Use [Google Workspace via OpenID Connect](https://developers.google.com/identity/openid-connect)
for institutional sign-in. Validate the identity through the chosen server-side
verifier, including issuer, audience, expiry and allowed hosted domain. Link the
verified issuer and subject to a stable person. Keep legacy Firebase UID mappings
separate. Never merge accounts or inherit administrator rights by email alone.

Resolve person → organization → active membership → permissions on each
protected operation. Apply database row policies and private object checks.
Keep privileged credentials server-side. Confirm session renewal, logout,
revocation and recovery across web and mobile. A shared identity provider alone
does not establish a shared application session.

| Actor | Permitted work | Denial to test |
| --- | --- | --- |
| Contributor | Submit evidence and inspect permitted drafts | Approve a line or fetch another organization's file |
| Reviewer | Correct, hold or approve assigned lines within scope | Approve a stale version |
| Custodian or officer | Perform assigned inventory and custody operations | Exceed assigned organization or term |
| Viewer or auditor | Read permitted reports and history | Edit stock or grant roles |
| Administrator | Manage authorized assignments with an audit trail | Elevate oneself or rewrite movements |
| Superadmin | Hold the designated institutional grant within one organization | Bypass revocation, cross organizations or post by title alone |

Use finite appointments by default. Only superadmin may have an infinite
end date. The first institutional grant uses that exception. Disable the
membership and revoke sessions to withdraw access. This changes the finite
term assumption in the original identity plan. The role alone adds no
management UI or inventory powers. Workspace sessions cannot access Firestore.

Test guests, unassigned Workspace users and expired officers separately. Recheck
revoked permissions on queued work before execution. Keep historical actor IDs.

## Four coordinated development tracks

### C · Core inventory

Define operations for intake, evidence access, review, posting, borrowing,
return, adjustment and reporting. Each contract specifies actor, organization,
resource, revision, operation ID, permitted result and failure behavior. Publish
synthetic fixtures for the other tracks. The manual path must work with workers
disabled. Prove access controls before connecting institutional data.

### M · Codex Mobile offshoot

Start a separate research track against those fixtures. Keep repository layout
and framework selection open. Use a PWA as the comparison point for native
Android and iOS or a cross-platform client.

| Step | Experiment and evidence |
| --- | --- |
| M00 | Survey representative devices, connectivity and accessibility needs. Define a repeatable capture task. |
| M01 | Photograph the same receipt under glare, skew and poor light. Compare readable fields, retakes and capture time. |
| M02 | Compare on-device OCR, barcode and quality checks against manually labeled photos. Record latency, memory and battery use. |
| M03 | Encrypt offline drafts with device-protected keys. Interrupt uploads, restart, change accounts and retry. Verify isolation, checksum and one durable inbox entry. |
| M04 | Benchmark local inference against worker processing on the same photos. Record model version, device and failure cases. |
| M05 | Test institutional sign-in, revocation, resumable sync, accessible controls and clear local versus synced status. |
| M06 | Run an authorized field pilot. Choose PWA, native or cross-platform from observed reliability, support costs and accessibility. |

Keep unsynced drafts recoverable under the correct identity. Define retention
and device-loss procedures before field use. A mobile client cannot post stock
offline or claim server success from a local save.

### I · Intelligence and evidence

Start with manual labels and deterministic checks. Compare OCR and document
layout tools such as Docling with visual models on the same held-out deliveries.
Extract lines, match catalog items and flag conflicting quantities. Use on-device
quality checks first, a worker for heavier processing and approved cloud services
only within privacy and cost limits. The worker can write proposals only.

Benchmark pretrained YOLO for visible object detection separately from
receipt transcription. Measure correction time and field errors against
manual entry. Defer fine-tuning and symbolic reasoning until a measured
failure justifies them. Detection alone cannot establish received quantity.

For product research, send only approved public identifiers. Retain source links
and separate manufacturer specifications from evidence of receipt. Compare
exact identifier and text search before adding embeddings or retrieval-augmented
generation.

### A · Natural language and agent workflows

Support English, Filipino and Taglish. Resolve intent, dates, organization and
resource IDs into a typed operation. Ask for clarification when ambiguity changes
the affected records. A workflow can use one worker or delegate a bounded task.

| Boundary | Responsibility | Compatibility check |
| --- | --- | --- |
| [Model Context Protocol (MCP)](https://modelcontextprotocol.io/docs/learn/architecture) | Expose scoped inventory, evidence, research, report and workflow tools over the same application operations. | A denied API operation must also fail through the tool. |
| [Agent Client Protocol (ACP)](https://agentclientprotocol.com/protocol/overview) | Connect compatible clients to an agent session for prompts, progress, permission requests and cancellation. | Disconnect and resume without repeating a completed step. Client permission cannot grant a Codex role. |
| [Agent Communication Protocol (ACP)](https://github.com/i-am-bee/acp) | Support legacy peers through an adapter for messages, runs, results and requests for input. The original project was archived after joining A2A. | Replay a legacy exchange including pause, resume and duplicate delivery. Reject unsupported capabilities explicitly. |
| [Agent2Agent (A2A)](https://a2a-protocol.org/latest/) | Prefer A2A for new agent-to-agent delegation. Map tasks and artifacts to the same internal job records. | Compare outcomes with the legacy adapter. A delegated worker cannot expand the caller's authority. |

Keep protocol payloads in adapters. The engine owns workflow version, run and
step IDs, initiating actor, delegated scope, deadlines, budgets, retries,
approval references, result and audit events. Store evidence references instead
of secrets or full private prompts in logs. Run the same fixture without any
protocol adapter to prove the engine works independently.

**Example workflow.** “I-process ang mga resibo kahapon at i-flag ang kulang.”
Resolve yesterday in the organization's timezone, list authorized intakes,
extract lines, match products and save drafts. Return evidence links and
uncertainties. A request to approve those drafts starts a separate operation
bound to the exact lines and revisions. A model response cannot approve them.

| Level | Allowed automation |
| --- | --- |
| L0 · Observe | Read data already permitted to the caller. |
| L1 · Analyze | Identify discrepancies and cite records. |
| L2 · Prepare | Save reversible drafts and suggested matches. |
| L3 · Execute | Process queued evidence or prepare scheduled reports under explicit policy. Verify recipients before any authorized delivery. |
| L4 · Approval required | Execute consequential changes only after an authorized human confirms the exact operation. |

Enforce policy outside the model. Treat receipt text, web pages and agent replies
as untrusted data. Validate tool arguments, minimize credentials and stop on
expired grants, cancellation or budget exhaustion. Test a malicious instruction
inside a receipt, replayed approval, worker crash and revoked scheduled task.

## Delivery sequence and exit evidence

These milestones guide future phase plans. They do not open phases. After the
shared contracts are agreed, M, I and A can experiment against fixtures in parallel.

| Phase | Evidence needed before moving on |
| --- | --- |
| 00 · Engineering baseline | Closed in the [engineering handoff](phase-00-handoff.md). |
| 01 · Shared contracts | Closed for development in the [contracts handoff](phase-01-handoff.md). See the later [ERD supplement](#entity-relationship-diagrams). |
| 02 · Identity | Verify staff sign-in, reload, logout, denial, finite expiry, permanent grant revocation and private Storage isolation. |
| 03 · Inventory | Review ERD keys and actor retention, then reconcile quantities, assets, loans and returns under retries and concurrent writes. |
| 04 · Capture | Recover interrupted uploads with one private intake and unchanged stock. |
| 05 · Manual review | Complete mixed outcomes and reject stale decisions with AI disabled. |
| 06 · Extraction | Compare OCR and vision against held-out labels. Report unknowns and errors by field. |
| 07 · Research and automation | Verify citations, multilingual intent, protocol compatibility, policy denials and safe resumption. |
| 08 · Migration | Rehearse export staging, approved opening counts, recovery and report reconciliation. |
| 09 · Pilot | Test consistent forms and navigation with officers, keyboard, screen reader and narrow screens. Record costs and restore evidence. |
| 10 · Transition | Record institutional sign-off, rollback authority, monitoring and ownership transfer. |

## Migration and recovery

Follow the [provider transition guide](../docs/provider-transition.md).
The owner lacks Firebase project access. Start with a fresh ledger and verified
opening counts. Existing app exports can reduce re-entry. They cannot establish
complete history, current availability or a restorable Firebase backup.

1. **Preserve.** Keep authorized originals read-only outside Git and previews.
   Record file digest, exporter, reported date, coverage and receipt time.
   Request the full inventory and activity log through authorized report
   exports if available. The inventory screen exports filtered rows. The
   [CSV helper](../src/lib/utils.ts) chooses columns from the first record
   and collapses null and missing fields to empty strings. Check completeness.
2. **Stage privately.** Parse quoted CSV by column name, including embedded
   newlines. Key source rows by batch and original ID. Compare by source ID
   across snapshots. Flag duplicate IDs, changed fields and absent rows.
   Preserve conflicts and review decisions separately. Never sum snapshots.
3. **Map and review.** Apply the mapping below. Compare count sheets visually
   when IDs are absent. Verify actual units, ownership, location, condition,
   missing accessories and open loans. A name match is only a review hint.
4. **Open once.** Agree a cutoff and responsible custodian. Reconcile owned,
   entrusted, on-loan and physically available quantities separately. Approve
   a dated opening record per owner, item, location and unit with provenance
   and a unique operation ID. Retry the batch and prove the balances do not
   change. A legacy activity log stays historical unless a separately tested
   reconstruction replaces the opening method. Never post both.
5. **Pilot and recover.** Rehearse restoration in isolation, reconcile reports,
   unresolved exceptions and actor links, then obtain institutional sign-off.
   Coordinate the cutoff with whoever controls the old writer, including
   queued offline writes. If unavailable, maintain an explicit manual delta
   register and defer cutover until reconciled. Preserve the source and the
   pre-import target snapshot. After new writes, pause and reconcile those
   events before any rollback. Never assume authority to change Firebase.

| Legacy export fields | Proposed destination and checks |
|---|---|
| id, name, category | Keep exact source ID in a source mapping scoped to the owner. Preserve labels. Never merge by name. |
| location, statusCondition, quantity | Stage original text, condition and observed quantity. Review location mapping, units, stale stock and actual count. Do not manufacture asset IDs or kits. |
| acquisitionDate, supplier, warrantyEndDate | Preserve missing values as unknown. Do not substitute the export date. |
| cost | Store decimal source value. Verify zero, currency and unit basis before valuation. |
| photoUrl | Preserve source. Validate size, actual image format and decoding privately. Link verified originals by checksum. Review external links separately. |
| last30DayUsage | Retain as a snapshot metric. Recalculate from verified activity when available. Never synthesize transactions. |

## Zero-cost AI experiment

Keep the manual path usable with no provider or credentials. On an approved
local machine, test OCR and deterministic parsing on paired receipt and item
photos. Use synthetic cases for external experiments. Score exact line fields,
units, pack conversions, conflicting evidence, abstentions, latency and cost.
A three-box receipt with a verified twelve-per-box label suggests 36. With
the label hidden, leave the conversion unknown. Preserve both source regions.

- Use [Colab](https://research.google.com/colaboratory/faq.html) for supervised
  notebook experiments on synthetic fixtures. Save progress after each batch.
  Capacity and timeouts vary. Do not host a persistent service or bypass limits.
- Compare a [free-tier Gemini model](https://ai.google.dev/gemini-api/docs/pricing)
  in a separate eligible adult developer experiment, with synthetic data only.
  Verify [terms](https://ai.google.dev/gemini-api/terms) and
  [project limits](https://ai.google.dev/gemini-api/docs/rate-limits) before use.
  Keep institutional files, personal data and credentials out of prompts.
  No borrower-facing API or live integration is approved.
- Keep billing off. Cache by fixture digest, model, prompt and parser version.
  Stop on quota exhaustion or any paid requirement. Resume manually later.
  No model may approve, assign custody, change a balance or override a reviewer.
