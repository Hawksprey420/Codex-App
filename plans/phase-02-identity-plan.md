---
artifact: phase-plan
phase: 2
status: complete
master: plans/master.md
previous_handoff: plans/phase-01-handoff.md
---

# Phase 02 · Workspace identity

Implement the [approved identity flow](../docs/workspace-sso.md) behind an
isolated server configuration. Preserve the legacy checkout and the
[Phase 01 boundary](phase-01-handoff.md). Do not bridge Workspace identities
to legacy Firebase privileges or enable inventory posting in this phase.

## Verification contract

1. Test valid and denied Google credentials before exchanging them. Verify
   audience, issuer, expiry, subject, hosted domain, verified email and nonce.
2. Bind a challenge to one browser, origin and exchange. Test missing configuration,
   wrong origin and replay. Keep provider secrets, raw credentials and proof
   records outside client-readable storage.
3. Match the verified Google subject to the provider identity and live Supabase
   session. Require an explicit, active membership. Keep terms
   finite except for the [revocable institutional superadmin](master.md#identity-and-authorization)
   approved on 31 December. Test denial after disabling even a permanent grant.
   One pending request per person and organization grants no access.
4. Recheck proof and scope on session renewal and logout. Test direct sessions,
   unassigned and revoked users, expired terms, missing sessions, isolated
   organizations, sign-out failure and cleared cookies.
5. Exercise the browser flow, refresh, local logout and denied database and
   private object access with synthetic identities in an isolated project.
   Compare results to the [shared contracts](../docs/shared-contracts.md).

## Exit gate

Record target project isolation and actual sign-in results without credentials.
Require real Google and Supabase interoperability, access denials, accessible
browser feedback and recovery evidence before closing the phase. Keep Phase 03
closed until the [checkpoint](phase-02-checkpoint.md) is superseded by a handoff.
