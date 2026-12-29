---
artifact: phase-checkpoint
phase: 1
status: superseded
sequence: 1
plan: plans/phase-01-contracts-plan.md
head_commit: 6ea7369f45d1741ff60252e1d136f0f42e9db7ce
working_tree: dirty
updated_at: 2026-12-29
---

# Phase 01 · Identity and shared contracts

Historical opening snapshot. See the [final handoff](phase-01-handoff.md) for the decisions and exit evidence.

## Completed Tasks

Reviewed Binturong sign-in and access decisions. Drafted the [identity contract](../docs/workspace-sso.md),
denial matrix and [synthetic delivery cases](phase-01-contracts-plan.md).
Adapted the README walkthrough from branding revision `235b982`.

## Current Task

Establish which server-side assertion proves managed Workspace membership.
Provider selection, owner review and remaining operation contracts are open.

## Repository State

Hawksprey420/Codex-App on `dev/local-setup`. Changed `README.md`, `plans/INDEX.md`
and `plans/current.md`. Added `docs/workspace-sso.md`, `plans/phase-01-contracts-plan.md`
and `plans/phase-01-checkpoint.md`. No application changes.

## Verification Evidence

The Phase 00 advancement check passed at the base revision. Compared fetched
Binturong refs with Git and reviewed routes, identity, account lookup, session
hooks, proxy and test definitions. Checked the README example against the
transaction and report handlers. The inspector recognized Phase 01 as active,
skill discovery verified 17 entries and 77 local or pinned source links resolved.
No live login, rendered GitHub preview or Binturong tests run.

## Versions and Digests

Binturong dev `b6cf0072e2a5c04d31a20bbee087549e1913e35d` and main
`92099ef8a0fa4885c83d63ff0c9beaf832b5bba7`. Codex baseline above.

## Decisions

Use Google Workspace for identity. Separate Codex permissions, session and
audit history from Binturong staff roles. Require stable subject mapping.

## Known Failures or Blockers

A domain hint and verified email alone do not prove managed membership.
Hosted settings and sign-in availability remain unverified. The inherited
Firebase fallback and earlier calendar type errors remain outside this change.

## Next Action

Verify the signed domain evidence path with isolated fixtures. If unavailable,
revisit the provider integration before accepting the contract.

## Do Not Repeat

Preserve the Phase 00 handoff and the original prototype checkout. Keep private
credentials and raw tokens out of review artifacts.
