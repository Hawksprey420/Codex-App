---
artifact: phase-handoff
phase: 1
status: complete
plan: plans/phase-01-contracts-plan.md
final_commit: 82fb4cc64f1c5f81dabbb19fc369438ddda113dd
next_phase: 2
completed_at: 2026-12-29T22:15:21+08:00
---

# Phase 01 · Shared contracts accepted for development

The project owner approved the proposed development design on 29 December 2026.
This closes the [design review](phase-01-contracts-plan.md). Institutional release,
spending and real data access remain outside that approval.

## Exit evidence

- `13fff04` records the Binturong comparison, initial denial cases and delivery
  fixtures. See the [opening checkpoint](phase-01-checkpoint.md) for source revisions.
- `82fb4cc` resolves the [Workspace proof decision](../docs/workspace-sso.md)
  and defines [providers, isolation, recovery and operations](../docs/shared-contracts.md).
  Keep the same Workspace identity experience with application-specific grants.
  Use Google's signed credential before the Supabase exchange rather than
  relying on an account chooser hint or copying Binturong permissions.
- Reviewed the seven synthetic cases against the inventory types, transaction
  form, reporting behavior and Firestore rules. Added viewer denial, partial
  asset returns and disposal review. These are expected outcomes for future
  runtime testing. Legacy full-quantity return behavior is explicitly documented.
- The owner review covers the proposed permission split, isolated development,
  no additional spend and USG custody. Actual administrators and recovery
  contacts must be confirmed before provisioning institutional resources.

## Verification and limits

On the development worktree based on `13fff04`, an offline Node 22.24.0
experiment used the installed `google-auth-library` 9.15.1 and ephemeral
RSA keys. Only certificate retrieval was substituted with a local public key.
The harness called `verifyIdToken` and checked subject, verified email, domain
and nonce on the verified payload. One valid synthetic identity passed. Eight
variations were denied individually for absent domain, different domain,
wrong nonce, unverified email, absent subject, wrong audience, wrong issuer
or expiry. No live credentials were used. This was a one-time design check,
not a committed implementation or integration test.

At the contract revision, 84 local and pinned document references resolved
and `python scripts/check_skills.py` verified 17 skill entries. The opening
checkpoint records the earlier revision and is superseded here.

## Phase 02 entry

Start with a durable isolated sign-in regression suite and verify the actual
Google credential exchange, subject mapping, nonce consumption, refresh,
logout and denial of sessions without proof across API, database and storage.
Use synthetic fixtures before any authorized tenant test. No hosted sign-in,
policy enforcement, provider changes, spending or deployment was performed.
If the integration cannot establish the identity binding, keep access denied
and reopen the affected design decision. Preserve the isolated legacy baseline.
