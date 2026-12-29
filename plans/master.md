# Codex inventory architecture and delivery plan

**29 December 2026 · Architecture revision against [e95f231](https://github.com/Hawksprey420/Codex-App/blob/e95f231/plans/master.md).**
This revision records the Google Workspace decision, the mobile offshoot and
agent automation. [Phase 00](phase-00-engineering-plan.md) still covers the
engineering baseline only. The [phase index](INDEX.md) governs advancement.
Everything below describes the target unless marked current.

## The first useful delivery

An officer photographs a delivery, gets a durable receipt for the upload and
returns to the event. A reviewer can finish the inventory later, even during an
AI outage. The original stays private. Only approved lines change stock.

Use one synthetic delivery throughout development. The receipt says three boxes
of black pens. A label says twelve pens per box. With both pieces of evidence,
propose 36 pens. Cover the label and leave the conversion unknown. Approve one
line, hold another and retry the approval after a lost response. The ledger must
show exactly one receipt for the approved line.

## What stays and what changes

The [current application](../package.json) uses Next.js, Firebase Authentication,
Firestore and Genkit. Preserve Daven Villar's upstream attribution and the
inventory history. Use Hawksprey420 for development and reviewed candidates for
PalSU-USG under the [release workflow](../docs/engineering-workflow.md).
Keep institutional evidence out of public forks and previews.

| Decision | Direction |
| --- | --- |
| Institutional identity | Google Workspace is confirmed. Verify Binturong's actual sign-in and session contracts before integrating. |
| Data and sessions | PostgreSQL is the target. Supabase Auth, managed or self-hosted Postgres, private object storage and hosting arrangements need a provider decision and recovery rehearsal. |
| Application | Start with one Next.js application and a background worker. Web, mobile and agents call the same domain operations. |
| Automation | Allow scoped reads, analysis, drafts and preauthorized routine tasks. Require human approval for stock, custody and disposal. |
| Adjacent systems | Binturong retains governance records. Accounting remains separate. Share authorized references instead of copying entire receipts across systems. |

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
    Review --> Approval[Authorized decision per line]
    Approval --> Post[Transactional posting]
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
4. **Post.** Recheck active membership and revision inside the write boundary.
   Record the movement, balance change and audit event in one transaction.
   Enforce a unique receipt per intake line. On retry return the prior result.
   Test two concurrent issuances against the last available unit and a failure
   between movement creation and balance update.
5. **Account.** Track consumables by stock unit and equipment by asset ID.
   Ten projectors may share a catalog entry but require ten custody histories.
   Preserve loan and return links, condition, transfers and disposal. Correct
   balances with attributable adjustments. Reconcile reports against movements.

## Identity and authorization

Use [Google Workspace via OpenID Connect](https://developers.google.com/identity/openid-connect)
for institutional sign-in. Validate the identity through the chosen server-side
verifier, including issuer, audience, expiry and allowed hosted domain. Link the
verified issuer and subject to a stable person. Keep legacy Firebase UID mappings
separate. Never merge accounts or inherit administrator rights by email alone.

Resolve person → organization → active term membership → permissions on each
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
| Administrator | Manage authorized assignments with an audit trail | Silently rewrite prior movements |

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
| 00 · Engineering baseline | Complete the [existing review](phase-00-checkpoint.md) and handoff. |
| 01 · Shared contracts | Record provider decisions, data ownership, recovery plan, API fixtures and a role matrix. |
| 02 · Identity | Demonstrate Workspace sign-in, denied operations, term expiry and revocation in isolation. |
| 03 · Inventory | Reconcile quantities, serialized assets, loans and returns under retries and concurrent writes. |
| 04 · Capture | Recover interrupted uploads with one private intake and unchanged stock. |
| 05 · Manual review | Complete mixed outcomes and reject stale decisions with AI disabled. |
| 06 · Extraction | Compare OCR and vision against held-out labels. Report unknowns and errors by field. |
| 07 · Research and automation | Verify citations, multilingual intent, protocol compatibility, policy denials and safe resumption. |
| 08 · Migration | Rehearse imports and recovery, reconcile history and verify reporting parity. |
| 09 · Pilot | Obtain officer feedback, accessibility results, operational costs and restore evidence. |
| 10 · Transition | Record institutional sign-off, rollback authority, monitoring and ownership transfer. |

## Migration and recovery

Follow the [provider transition guide](../docs/provider-transition.md). Decide
between verified opening counts and an authorized legacy import. Preserve a
protected snapshot, IDs, timestamps, original media references and unresolved
exceptions. Reconcile per-item balances, outstanding loans and historical actors.
Do not replay movements on top of imported current balances.

Keep development, preview and institutional data separate. Freeze legacy writes
including pending clients, reconcile the final delta and enable only one writer.
Before new writes, restore the old writer if acceptance fails. After new writes,
freeze both and reconcile the delta before reverting. Require a tested restore
and institutional approval before production cutover.
