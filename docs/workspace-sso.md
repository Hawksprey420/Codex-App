# Google Workspace sign-in for Codex

**Phase 01 design review · 29 December 2026**
Google Workspace is the institutional identity provider. Supabase Auth is the
candidate session service. Codex still uses the [Firebase popup](../src/firebase/non-blocking-login.tsx)
and [Firestore permissions](../firestore.rules). These proposed changes have no
effect on current access.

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
| Start | Check origin and use a configured callback per environment. Reject untrusted hosts. Keep OAuth state and verifier bound to the initiating client. |
| Verify | Validate the issuer, audience, expiry and subject for the token being consumed. Require provider-verified Google identity and trustworthy Workspace membership evidence. |
| Link | Map a verified issuer and subject to an internal person. Keep Google and Supabase subjects in separate namespaces. Review legacy UID links explicitly. A renamed or recycled email cannot transfer privileges. |
| Enroll | Record at most one pending request per identity and organization. An authorized administrator assigns organization, role and term. No self-grant or hardcoded administrator address. |
| Authorize | Resolve active membership on protected operations, including refresh, evidence access, queued jobs and writes. Enforce row and object policies. Deny expired or disabled users. |
| End | Clear Codex cookies and revoke the local session. Report revocation failure without logging credentials. Do not promise logout from Google or other apps. |

### Open decision · proving Workspace membership

Binturong sends `hd` to the account chooser and compares the verified email
domain. Its reviewed verifier does not check the signed Google `hd` claim.
[Google's OpenID Connect guidance](https://developers.google.com/identity/openid-connect/openid-connect#obtainuserinfo)
distinguishes the request hint from the returned claim. A Supabase session token
and a Google ID token have different issuers and audiences.

Before selecting the session integration, demonstrate how the server can verify
the configured hosted domain from a validated Google assertion or equivalent
trusted institutional source. Use an isolated test tenant. Record only claim
availability and pass or fail outcomes. Never store raw tokens in test evidence.
If the integration cannot supply this proof, deny enrollment and revisit the
provider flow. An email suffix or editable profile field cannot substitute.

## Acceptance matrix for isolated tests

| Synthetic case | Expected result |
| --- | --- |
| Unrecognized origin, wrong callback host or mismatched verifier | Reject before granting a session |
| Campus-looking email with missing or wrong hosted-domain proof | Deny enrollment and access |
| Valid Google account, mismatched Auth subject or unverified identity | Deny access |
| Verified identity with no Codex membership, repeated sign-in | One pending request, no protected data |
| Active viewer in organization A | Read authorized reports in A. Deny posting, role changes and organization B. |
| Editor in Binturong only | No inherited inventory permission |
| Term expires during refresh or before a queued write | Deny the next protected operation |
| Local sign-out during provider failure | Clear local cookies and record failure without personal data |

See [Phase 01](../plans/phase-01-contracts-plan.md) for the delivery fixtures
and exit criteria.
