---
artifact: phase-checkpoint
phase: 2
status: superseded
sequence: 12
plan: plans/phase-02-identity-plan.md
head_commit: 15e7f0dafd95b065b89655e657a03f06eae2027e
working_tree: dirty
updated_at: 2026-12-31
---

# Phase 02 · Workspace identity

Historical checkpoint. See the [final handoff](phase-02-handoff.md) for resolution of the checks and migration history below.

## Completed Tasks

Implemented the [Workspace contract](../docs/workspace-sso.md) in an isolated
mode. Added a login and status UI, verifier, challenge and session endpoints,
membership and proof migration, setup instructions and offline regressions.

## Current Task

Validate actual provider subject mapping, session behavior and access denials
using approved test identities. Production authorization now includes one owner sign-in test and session checks.

## Repository State

Hawksprey420/Codex-App, dev/local-setup, uncommitted work on the revision above.
Changed README, package manifest and lock, Workspace documentation, phase index
and current snapshot, app layout and login, and both legacy AI entry points.
New paths include .env.example, docs/workspace-setup.md, Phase 02 plan and
checkpoint, src/app/login/{firebase-login,workspace}.tsx, src/auth/google.ts,
src/app/api/workspace/[action]/route.ts, src/middleware.ts, the Workspace SQL
migration under supabase/migrations and tests/workspace.test.ts.

## Verification Evidence

- The initial test failed on the absent verifier. After implementation,
  `npm run test:auth` passed three suites covering signed claim checks, actual
  migration SQL on synthetic PostgreSQL Auth tables, and the Next handler with
  simulated Google certificates and Supabase HTTP responses. Includes wrong
  origin, replayed challenge consumption, disabled and expired membership,
  mismatched subject, direct role denial, refresh rotation and failed logout.
- Production build via Node and the Next CLI passed on Windows after moving
  provider selection to request time. Previously the profile route failed
  during static rendering without a Firebase provider.
- Local headless Chrome at 375 × 800 checked the dashboard redirect, missing
  configuration, mobile width and absence of Firebase requests. Simulated
  Google and API responses exercised pending, viewer and logout screens.
  External resources were blocked. No real account or hosted access tested.
- `npm run typecheck` still reports the three inherited calendar errors
  concerning IconLeft and untyped className. Next skips type checking and lint.

### Hosted database · 30 December 2026

The owner authorized the production database for the identity migration because
of project limits. This supersedes the local-only assumption for this step.
The dashboard SQL editor applied the migration in one transaction after confirming
the schema and RPCs were absent, all eight Auth columns existed and both foreign
key targets permitted references. The editor text matched the local migration.

Read-back found four RLS-enabled tables, five RPCs executable by the service role
and none by anon or authenticated. Authenticated schema usage was denied.
An unmatched session returned no grant. There were zero memberships.
No Google credential exchange, application deployment or inventory migration occurred.

The CLI migration history table did not exist at preflight. Treat migration
`202612290001` as manually applied on this database. Compare schema and reconcile
migration history before merging this file into `main`. The dashboard shows
production deployment enabled for the fork's `main` at the repository root.
Replaying `create schema codex` would fail because the schema exists. Keep
follow-up changes in new migration files and let Supabase apply them through
GitHub. Check deployment logs and schema after each release.
This does not authorize production fixtures or granting staff access.

### Local app with hosted Auth · 31 December 2026

The owner authorized temporary live authentication testing from localhost,
including an Auth user, session and pending membership. No role changes,
inventory operations, migration replay or deployment. Stop the local server
after testing. Do not reuse this exception for later releases.

All three offline suites passed with `npm run test:auth`. Supabase Auth settings
returned HTTP 200 with Google enabled. With Next dev bound to loopback on
port 9002, HTTP checks saw the dashboard redirect to login (303), Staff
sign-in (200), signed-out session (401) and a live challenge (200, HttpOnly).
These checks precede the interactive Google credential exchange.

### First superadmin · 31 December 2026

The owner subsequently requested one designated institutional identity as
the first superadmin. The local server recorded a login response of 202
(pending). A read-only CLI query against the configured project found no
matching pending membership and zero superadmins. Do not substitute another
pending user. No production grant or role migration has been applied.

The new local migration 202612310001 extends the role constraint only.
The SQL regression failed against the original constraint, then all three
suites passed with both migrations via npm run test:auth. Tested a scoped
superadmin session, cross-organization denial and expiry. npm run typecheck
still reports the same three calendar errors. No management UI or additional
inventory permissions are included. To withdraw an applied grant, disable the
specific membership and revoke its sessions before removing role support.

After the designated account signed in, a second read-only CLI query found
exactly one enabled pending membership for the configured organization.
The confirmed Auth email and verified Google email matched the approved
account. Its only provider identity matched the stored Google subject.
There were still zero superadmins and no migration history table.

### Permanent institutional membership · 31 December 2026

The owner approved a revocable, permanent first superadmin while retaining
finite appointments. The new regression reproduced an unintended permanent
administrator grant before the constraint change. All three npm run test:auth
suites then passed, including finite expiry, permanent access, disabling
and session deletion. This supersedes the prior local-only migration status.

The CLI applied 202612310001 and the specific grant in one production DO
statement with a strict verified identity, pending membership, organization
and first-superadmin check. A separate read-only query confirmed two validated
constraints, one matching permanent superadmin, one total superadmin, one
remaining pending request and no migration history table. Reconcile both
manual migrations before merging. Do not replay either migration.
Disable the membership and revoke sessions to withdraw access. To revert
the permanent term only, set a reviewed finite end date for that membership.

### Design reconciliation · 31 December 2026

The [master plan](master.md#entity-relationship-diagrams) now reconciles the
earlier architecture discussion and prototype proposal at `51c6782` with
the Phase 01 contracts at `15e7f0d` and the two local Workspace migrations.
The original handoff stands. Reviewer approval and custodian posting remain
separate. The active plan now reflects the permanent grant exception.
Resolve deletion of historical actors before ledger implementation.
The five Mermaid blocks rendered locally in Chromium with Mermaid 11.17.2.
No schema change or hosted verification was part of this documentation review.

### Read-only schema comparison · 31 December 2026

On the uncommitted 15e7f0d worktree, npm run test:auth passed all three
suites again. Applied both migration files to disposable PGlite using the
Auth test fixture. Compared its catalog with supabase db query --read-only
against the configured hosted project. No differences in the selected
18 column definitions, 13 key and check constraints, four tables' RLS
and browser-role DML checks, or five RPC signatures, results, security
definer settings, configuration, body digests and role execution checks.
Hosted anon and authenticated roles lacked schema usage. No custom triggers
or policies were present in codex. This comparison does not test Storage,
session rotation or the full hosted Auth schema.

The migration history table was absent. No production changes were made
in this check. Record both versions as applied before merging, after
rechecking for drift. Never replay the migrations against this schema.

### Hosted sign-in and logout · 31 December 2026

The local server logged a pending login (202) and a subsequent successful
login (200). The owner confirmed the superadmin status screen. A read-only
count of unexpired proofs joined to matching Auth sessions, people and enabled
superadmin memberships for the configured organization was one. Logout
returned 200, the next session check returned 401 and the same count was zero.
No authenticated session request appeared between login and logout. These
checks do not establish reload persistence or refresh token rotation.

On a separate sign-in, POST /api/workspace/login returned 200 followed by
POST /api/workspace/session returning 200. The owner reported the superadmin
screen after reload. This verifies session persistence for the current login.
It did not exercise token expiry or rotation.

### Product decisions and export review · 31 December 2026

On the uncommitted development tree based at 15e7f0d, extended the ERD
supplement from 1dd6a73 with [30 decisions](inventory-decisions.md), proposed
relationships, migration order and a synthetic AI experiment. Local Python
CSV comparison confirmed overlapping source snapshots. Keep raw inputs,
review output and counts outside Git. Without project-level source access,
start with verified opening balances and separately approved history.
No hosted writes, imports, AI calls or application changes in this review.
Eight diagrams rendered with local Mermaid 11.17.2 in headless Chromium.
The Phase 02 exit checks below still apply.

## Versions and Digests

Node 22.24.0, Next 15.5.9, google-auth-library 11.4.1,
@supabase/supabase-js 2.121.0, PGlite 0.6.4 and tsx 4.21.0.
See the [lockfile](../package-lock.json) for integrity hashes.

## Decisions

Only Workspace mode uses the new flow. The default legacy mode is preserved.
No Workspace session authorizes Firestore. In Workspace mode legacy pages redirect
to staff sign-in, and both legacy AI actions are disabled. Pending requests
require explicit grants. The institutional superadmin may have a permanent term.

## Known Failures or Blockers

The CLI can read the project. Live token rotation and Storage
isolation still need verification. Calendar errors remain. No Phase 03 approval.

## Next Action

Verify token rotation and private Storage denials in an isolated environment.
