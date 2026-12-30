---
artifact: phase-handoff
phase: 2
status: complete
plan: plans/phase-02-identity-plan.md
final_commit: 83accac4c341a8746845747085b5536fd6f3645c
next_phase: 3
completed_at: 2026-12-31T06:40:00+08:00
---

# Phase 02 · Workspace identity

Closed for development. [Plan](phase-02-identity-plan.md) · [Earlier evidence](phase-02-checkpoint.md)
· [Local test procedure](../docs/workspace-setup.md)

## Exit evidence

- Earlier owner-assisted sign-in on localhost against hosted Google and
  Supabase recorded pending enrollment, an approved superadmin login,
  reload, logout, subsequent 401 and a matching proof count falling from one
  to zero. The institutional membership remains revocable. No new hosted
  login was needed for this review.
- Three offline suites passed with `npm run test:auth`. Signed fixtures,
  PGlite and the route with simulated providers cover claim validation,
  missing configuration, replay, cross-organization access, disabled and
  expired appointments, proof expiry, cookie rotation and logout failures.
- In a fresh Docker project, both migrations applied to PostgreSQL 17.
  `supabase status --workdir $tmp -o json | node tests/workspace-local.mjs`
  passed in 91 seconds. A synthetic direct Auth session expired after 90
  seconds. The same setSession call used by the route renewed the token,
  advanced expiry and rotated the refresh token while retaining user and
  session IDs. Without Google proof the server returned no grant. After
  local logout refresh failed. These were isolated provider checks, separate
  from the hosted browser run.
- The service client read the private fixture. Anonymous and direct Auth
  clients before and after renewal could neither download, create a signed URL,
  enumerate the object nor upload. Direct RPC execution was denied. Cleanup
  left zero test users, objects or buckets. The stack was stopped. An initial
  test let Storage refresh the short JWT early. The passing test pins each
  probe to its intended bearer.
- Headless Chrome at 375 × 800 exercised the inventory redirect, keyboard
  activation, status text, retry, reload and sign-out on an isolated Next
  build. Google and successful session responses were simulated. Challenge
  and signed-out endpoints used local services. No horizontal overflow or
  Firebase requests. Use localhost consistently for local browser checks.
  The first probe using a numeric loopback host redirected to localhost.
- `npm run typecheck` passed after replacing obsolete DayPicker navigation
  overrides. `node node_modules/next/dist/bin/next build` passed on an isolated
  source copy in Workspace mode without the live environment file. The Next
  build skips lint and types. `npm run lint` stopped at ESLint setup.

## Revisions and compatibility

Base 15e7f0d, calendar 4da1e97, identity and tests 83accac, reviewer
instructions d9d3155. Node 22.24.0, Next 15.5.9, Supabase CLI 3.8.0,
supabase-js 2.121.0, GoTrue 2.200.0, Storage 1.112.34, Postgres 17.12.0.012.
Legacy Firebase login remains the default. Workspace mode redirects legacy
pages, disables legacy AI actions and grants no Firestore access.

| Migration | Git blob |
|---|---|
| 202612290001 | 1517e4d6939f4a1f2c1031a8e0e2b39d6f85fce7 |
| 202612310001 | a77bbf11744e67eaafda9718f519ccea01c06802 |

The hosted comparison matched the local migrations for 18 columns,
13 constraints, four table access checks and five function checks.
The history table was absent. The CLI recorded exactly these two existing
versions with migration repair --status applied. Independent read-back
returned workspace and superadmin. This supersedes earlier repair reminders.
Never replay the migrations. If history drifts, pause deployment, compare
the live schema and correct only verified metadata. Use new migrations for
schema changes. No inventory import, push or release occurred.

## Limits and next phase

This was a self-review. No production token-expiry experiment, institutional
Storage objects, physical device or assistive technology session were used.
Recheck policies when the actual evidence bucket is introduced. Keep
Firebase isolated and revoke affected sessions if identity binding fails.

Phase 03 can start with the [inventory decisions](inventory-decisions.md).
Resolve historical actor retention before ledger foreign keys. Confirm
that removing a login cannot erase decisions, grants or movements. Rehearse
on synthetic fixtures first. Deployment and import require separate scope.
