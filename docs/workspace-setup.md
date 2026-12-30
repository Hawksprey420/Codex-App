# Run Workspace sign-in in isolation

Phase 02 brings up a staff sign-in and session status page. The inventory
application still uses Firebase. No mapping from a Workspace login to Firestore
exists. Use a separate local or preview configuration for this work.

## Local checks without accounts

Use Node 22 and npm. Install with `npm ci` and run `npm run test:auth`. The
tests use generated keys, a mocked Supabase HTTP service and in-memory
PostgreSQL with synthetic Auth tables. They contact neither provider.

Copy [.env.example](../.env.example) to an ignored `.env.local` only if that
file does not exist. Set `CODEX_AUTH_MODE=workspace` before starting or building.
With incomplete settings, the login page reports sign-in unavailable. The
legacy branch of the application still uses the inherited Firebase configuration
when Workspace mode is off. Avoid starting it against institutional data.

## Exercise local Auth and private Storage

Use Docker and a fresh Supabase CLI project outside the checkout, with no
application environment file or linked project. Run supabase init there.
In its generated config set the API port to 37321, choose free database
ports and set auth.jwt_expiry to 90 seconds. Copy the two SQL migrations
into its supabase/migrations directory and start that project locally.
From this repository in PowerShell, use the temporary project path for $tmp.

~~~powershell
supabase status --workdir $tmp -o json | node tests/workspace-local.mjs
~~~

Pipe the output directly. It includes local credentials. The test accepts
only the fixed loopback URL. It creates and removes a synthetic Auth user
and private bucket, waits for expiry, checks renewal and logout and denies
access without Workspace proof. Stop the disposable project afterward.
This test has no Google dependency. Use localhost consistently in browser
URLs and CODEX_ORIGIN because Next can normalize loopback redirects to localhost.

## Configure a separate test project

1. Confirm ownership and isolation of the Google test client, Supabase project
   and local origin. Do not reuse Binturong or production settings. Use a
   synthetic account in an approved managed domain. Confirm the expected hosted
   domain with the Workspace administrator. The sample domain is a candidate.
2. Register the exact JavaScript origin, including scheme and port, with
   [Google Identity Services](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
   Set `CODEX_ORIGIN` to that origin without a trailing slash. Use HTTPS outside
   local development. Set `GOOGLE_CLIENT_ID`, `SSO_ALLOWED_DOMAIN` and a fixed
   `CODEX_ORGANIZATION` for this installation.
3. Enable [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
   for the same client ID. Keep nonce verification enabled. Store the Google
   OAuth secret in provider configuration. The application needs only the
   client ID. Disable unrelated sign-in methods in this isolated project.
4. Set `SUPABASE_URL` to the project origin, and set `SUPABASE_PUBLISHABLE_KEY`
   and `SUPABASE_SECRET_KEY` from that project. Keep these variables server-side.
   Never use a public environment prefix for the secret. Do not copy tokens into
   tickets, logs or test snapshots.
5. Review the [migration](../supabase/migrations/202612290001_workspace.sql)
   and run `npm run test:auth` locally. Keep changes in `supabase/migrations/`
   and let the [Supabase GitHub integration](https://supabase.com/docs/guides/deployment/branching/github-integration)
   apply reviewed files. Verify the target branch and migration history first.
   The fork's `main` deploys to production. Both the identity migration and the [superadmin constraint](../supabase/migrations/202612310001_superadmin.sql) ran manually. The CLI subsequently recorded both as applied.
   Verify both versions in migration history before releasing.
   Do not replay the SQL. The migration expects Supabase Auth tables, roles
   and the Data API. It adds a private schema and server-only RPCs. Do not
   expose the schema or grant browser roles access to the RPCs. No inventory
   table or Storage bucket is provisioned here.
6. Restart Next with `npm run dev`. Visit the configured origin at `/login`.
   First sign-in records a pending membership. Repeating it must leave one row
   and no inventory access. An authorized test administrator must independently
   verify the provider identity and person before assigning a role and term.

For an isolated test only, a database owner can inspect the pending request and
grant a temporary viewer role. Supply the verified person UUID as a bound
parameter. Never grant by an email suffix. Confirm exactly one row changed.

```sql
select p.id, p.user_id, m.organization
from codex.people p join codex.memberships m on m.person_id = p.id
where m.role is null and not m.disabled;

update codex.memberships
set role = 'viewer', starts_at = now(), ends_at = now() + interval '15 minutes'
where person_id = $1 and organization = $2 and role is null and not disabled
returning person_id;
```

## Test and recover

Sign in again, verify the organization and role, reload and sign out. Repeat
with the membership disabled and expired. Check pending, cross-organization
and wrong-domain cases in the [acceptance matrix](workspace-sso.md). Test
a short Supabase token lifetime to exercise refresh before the Google proof
expires. A session refresh cannot renew Google proof. Repeat authentication
when it expires. Check that direct Auth logins cannot read private records.

For recovery, stop the isolated app, disable test grants, invalidate test
sessions and preserve evidence of failed checks without credentials. If logout
reports an error, verify revocation in the test project. Review database changes
before restoring an isolated snapshot. Do not redirect users to legacy Firebase
as a fallback. No institutional release is authorized.
