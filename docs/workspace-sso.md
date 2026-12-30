# Google Workspace sign-in for Codex

**Phase 02 · Local implementation** · [Setup and test procedure](workspace-setup.md)

Workspace mode uses [server-side verification](../src/auth/google.ts) and Supabase Auth.
Legacy mode retains the [Firebase popup](../src/firebase/non-blocking-login.tsx) and
[Firestore permissions](../firestore.rules). Workspace mode has no inventory access
until the data migration. Hosted checks covered pending enrollment, an approved sign-in, reload and logout.

## What Binturong does

Reviewed the remote development revision `b6cf007` and main revision `92099ef`.
The Google routes, identity helpers and staff account logic match. The
[main proxy](https://github.com/PalSU-USG/Binturong/blob/92099ef8a0fa4885c83d63ff0c9beaf832b5bba7/binturong-open-usg/src/proxy.ts)
also forces maintenance mode in Vercel production. Source review cannot establish
that the hosted sign-in path is available or how its provider is configured.

1. [POST /auth/google](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/src/app/%28frontend%29/auth/google/route.ts)
   checks the request origin against configured hosts. Supabase starts Google
   OAuth with an account chooser, a hosted-domain hint and a fixed callback.
2. [GET /auth/callback](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/src/app/%28frontend%29/auth/callback/route.ts)
   exchanges the code server-side. [Identity verification](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/src/auth/googleIdentity.ts)
   checks Supabase claims, OAuth authentication, the exact configured email
   domain and the current Auth user. Subject and confirmed email must agree.
   It requires a verified matching Google identity and rejects mixed providers.
3. [Staff lookup](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/src/auth/staffAccount.ts) uses normalized email. Active
   staff with sufficient Payload permissions enter the admin area. Unknown
   users get a [deduplicated access request](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/src/collections/AccessRequests/index.ts).
   Disabled users remain blocked. A non-active result clears the SSO session.
4. [Session handling](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/src/auth/supabaseRequest.ts) uses HTTP-only, SameSite=Lax
   cookies, secure in production. The [proxy](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/src/proxy.ts) propagates
   refreshes on eligible page requests. The [Payload strategy](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/src/auth/supabaseStrategy.ts)
   checks identity and current staff access again on authenticated SSO requests.
   Native password login remains separate. Logout attempts local Supabase sign-out
   and clears session and verifier cookies even if upstream sign-out fails.

The [identity tests](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/tests/int/sso-identity.int.spec.ts),
[origin tests](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/tests/int/sso-origin.int.spec.ts) and
[staff browser scenarios](https://github.com/PalSU-USG/Binturong/blob/b6cf0072e2a5c04d31a20bbee087549e1913e35d/binturong-open-usg/tests/e2e/staff-sso.e2e.spec.ts) are
reference cases. They were inspected, not executed in this review.

## Codex contract

Reuse the Google sign-in experience and separate approval step. Each application
owns its session and permissions. A Google session may simplify account selection.
Never accept a Binturong cookie, Payload role or Firebase profile as a Codex grant.

| Boundary | Required behavior |
| --- | --- |
| Start | Allow only configured origins and bind the one-time challenge to the initiating client. |
| Verify | Validate the issuer, audience, expiry and subject for the token being consumed. Require provider-verified Google identity and trustworthy Workspace membership evidence. |
| Link | Map a verified issuer and subject to an internal person. Keep Google and Supabase subjects in separate namespaces. Review legacy UID links explicitly. A renamed or recycled email cannot transfer privileges. |
| Enroll | Record at most one pending request per identity and organization. An authorized administrator assigns organization, role and term. No self-grant or hardcoded administrator address. |
| Authorize | Resolve active membership on protected operations, including refresh, evidence access, queued jobs and writes. Enforce row and object policies. Deny expired or disabled users. |
| End | Clear Codex cookies and revoke the local session. Report revocation failure without logging credentials. Do not promise logout from Google or other apps. |

### Decision · verify the Google credential before issuing Codex access

Use Google Identity Services and the Supabase **ID token** flow on the server.
The Binturong redirect flow supplies an account chooser hint and checks a verified
email domain. Its reviewed verifier does not establish the signed Google `hd` claim.
A Supabase access token, Google API access token, editable user metadata or email
suffix cannot replace the original Google ID token for this check.

1. Start a short-lived, single-use challenge bound to the initiating browser and
   configured environment. Check the origin and CSRF binding on credential POST.
   Send Google the lowercase hexadecimal SHA-256 digest of the random nonce.
   Keep its raw value server-side. Consume the challenge atomically.
2. Send the Google Identity Services credential over HTTPS to the Codex server.
   Use [Google's supported verifier](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)
   with the expected client ID for that environment. Verify signature, issuer,
   audience and expiry. Check the returned nonce against the challenge digest,
   require a nonempty subject and verified email, and compare the signed `hd`
   exactly with the configured Workspace domain. Fail closed on missing configuration,
   missing claims, mismatch, replay or verifier failure. Keep issuer and subject
   as the identity key even if the address changes.
3. Only after those checks call
   [Supabase Auth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
   with `signInWithIdToken({ provider: 'google', token: credential, nonce: rawNonce })`
   from the server. Keep nonce verification enabled. Do not accept a second credential
   or an existing client session as the exchange result.
4. Verify the returned Supabase session for the expected project. Match the
   provider identity to the verified Google subject using trusted Auth data.
   Require the expected Google provider, Supabase user and a unique internal
   mapping. Quarantine conflicts for review. Never auto-link by email. Confirm
   the provider subject field and linking behavior in Phase 02 before enabling access.
5. Store short-lived, server-written verification evidence keyed to the Supabase
   user and [session ID](https://supabase.com/docs/guides/auth/sessions), mapped
   person and domain. Limit validity to the Google assertion expiry or an earlier
   policy cutoff. Keep credentials out of logs and persistent evidence. Issue
   secure HTTP-only, SameSite=Lax web cookies in production. A pending request
   gives no inventory access.
6. Require the live session, matching unexpired evidence and current membership
   at the API, database and private storage boundaries. Default-deny direct
   Supabase sessions without proof, even for a previously approved person.
   Only trusted server code can write proof. Refresh cannot extend its expiry.
   Reauthenticate when proof expires. Revoke proof on logout before local cleanup.
   Reject queued operations after revocation.

Phase 02 must verify the actual exchange and row policies with isolated accounts.
If the subject binding or session evidence cannot be enforced, stop enrollment
and revisit the integration. Never downgrade to a domain hint.

## Institutional superadmin

An organization may appoint a superadmin for a finite term or until revoked.
Only this role may use PostgreSQL infinity for the membership end. A missing
end date never authorizes access. To change a permanent grant to another role,
set a finite end in the same update. Disabling the membership blocks the next
access check. Session and Google proof lifetimes stay unchanged.

The role is scoped to the organization. It confers no Firestore permissions,
stock authority or Supabase project administration. Phase 02 displays the
role only. No email address or automatic promotion is built into sign-in.

## Acceptance matrix for isolated tests

| Synthetic case | Expected result |
| --- | --- |
| Unrecognized origin, untrusted host or mismatched challenge | Reject before granting a session |
| Valid Google proof and matching active grant | Permit only the assigned operation and organization |
| Direct Supabase login, mismatched identity, replayed nonce or refreshed session with expired proof | Deny protected reads and writes including direct database and storage access |
| Campus-looking email with missing or wrong hosted-domain proof | Deny enrollment and access |
| Valid Google account, mismatched Auth subject or unverified identity | Deny access |
| Verified identity with no Codex membership, repeated sign-in | One pending request, no protected data |
| Active viewer in organization A | Read authorized reports in A. Deny posting, role changes and organization B. |
| Editor in Binturong only | No inherited inventory permission |
| Term expires during refresh or before a queued write | Deny the next protected operation |
| Local sign-out during provider failure | Clear local cookies and record failure without personal data |

See [Phase 01](../plans/phase-01-contracts-plan.md) for the delivery fixtures
and exit criteria.
