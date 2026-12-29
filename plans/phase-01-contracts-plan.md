---
artifact: phase-plan
phase: 1
status: in_progress
master: plans/master.md
previous_handoff: plans/phase-00-handoff.md
---

# Phase 01 · Shared contracts

Define how Codex proves identity, grants access and records a delivery across
web, mobile and automated clients. Start from the [engineering handoff](phase-00-handoff.md)
and [architecture](master.md). Record progress in the [checkpoint](phase-01-checkpoint.md).

## Work and review

1. Compare Binturong's Google sign-in, account approval, refresh and logout
   with the [Codex identity contract](../docs/workspace-sso.md). Identify which
   signed claims the proposed provider actually makes available.
2. Record provider decisions for identity, storage, database, hosting and AI.
   For each, name the institutional owner, cost limit, isolated development and
   preview resources, production boundary, backup owner and restore criteria.
   Use the [transition checklist](../docs/provider-transition.md).
3. Define who may submit, read, correct, approve, post, return and audit in each
   organization and term. Include revoked users, mobile retries and delegated jobs.
4. Specify one shared operation contract per action. Include actor, organization,
   resource, expected revision, operation ID, input, result and failure behavior.
   Derive authority from verified server state. Use the same checks for UI and tools.
5. Review the fixtures below against the [domain questions](../docs/agents/domain.md).
   Record expected outcomes before implementing runtime tests.

## Synthetic acceptance cases

| Case | Input | Required outcome |
| --- | --- | --- |
| Access | An active Binturong editor with no Codex grant | At most one pending request and no inventory access |
| Evidence | Contributor retries an interrupted upload under the same operation ID | One private intake, no movement, no access from another organization |
| Quantity | Three boxes with the pack size covered | Keep three boxes and an unknown unit total. Hold posting. |
| Approval | Reviewer approves revision 4 after revision 5 corrects the line | Reject stale approval and retain both versions |
| Receipt | Three verified twelve-packs, response lost after posting | One receipt for 36 pens, one balance increase and the original result on retry |
| Return | Two officers simultaneously return the same single borrowed projector | One linked return, no second balance increase |
| Delegation | An officer loses posting rights while a job waits | Deny execution, retain the draft and record the decision |

## Exit gate

Review the contract and denial matrix with the responsible owners. Record
provider choices, rejected alternatives, recovery responsibilities and the
isolated test boundary. Resolve how to verify Workspace membership before
accepting the identity design. Link evidence and unresolved risks in a final
handoff. Phase 02 implements authentication after this gate. No live account
changes, data imports or deployment belong to this phase.
