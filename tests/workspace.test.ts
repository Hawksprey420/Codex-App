import { NextRequest } from 'next/server'
import { POST } from '../src/app/api/workspace/[action]/route'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { generateKeyPairSync, sign } from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'
import { PGlite } from '@electric-sql/pglite'
import { digest, verifyCredential } from '../src/auth/google'

test('verify signed Workspace credentials before exchanging any token', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const verifier = new OAuth2Client()
  const cert = publicKey.export({ format: 'pem', type: 'spki' })
  Object.assign(verifier, { getFederatedSignonCertsAsync: async () => ({ certs: { local: cert } }) })
  const now = Math.floor(Date.now() / 1000)
  const claims = { iss: 'https://accounts.google.com', sub: 'one', aud: 'web',
    email: 'one@campus.example', email_verified: true, hd: 'campus.example',
    nonce: digest('challenge'), iat: now - 60, exp: now + 600 }
  const encode = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url')
  function check(changes: object) {
    const body = encode({ alg: 'RS256', kid: 'local' }) + '.' + encode({ ...claims, ...changes })
    const token = body + '.' + sign('sha256', Buffer.from(body), privateKey).toString('base64url')
    return verifyCredential(token, 'challenge', 'web', 'campus.example', verifier)
  }
  assert.equal((await check({})).sub, 'one')
  for (const bad of [{ hd: undefined }, { hd: 'other.example' }, { aud: 'other' },
    { iss: 'other' }, { exp: now - 5 }, { nonce: 'wrong' }, { sub: '' }, { email_verified: false }]) {
    await assert.rejects(check(bad))
  }
})

test('only a live verified session with an active grant can read its role', async t => {
  const db = new PGlite()
  t.after(() => db.close())
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users(id uuid primary key, banned_until timestamptz);
    create table auth.sessions(id uuid primary key, user_id uuid, not_after timestamptz);
    create table auth.identities(user_id uuid, provider text, provider_id text);
    insert into auth.users values ('00000000-0000-4000-8000-000000000001',null);
    insert into auth.sessions select '00000000-0000-4000-8000-000000000002',id,null from auth.users;
    insert into auth.identities select id,'google','one' from auth.users;
  `)
  await db.exec(readFileSync('supabase/migrations/202612290001_workspace.sql', 'utf8'))
  await db.exec(readFileSync('supabase/migrations/202612310001_superadmin.sql', 'utf8'))
  const scalar = async (sql: string) => (await db.query<{v: unknown}>('select ' + sql + ' as v')).rows[0].v
  const uid = "'00000000-0000-4000-8000-000000000001'"
  const sid = "'00000000-0000-4000-8000-000000000002'"
  const args = uid + ',' + sid + ",'campus.example','usg'"
  const read = 'codex_access(' + args + ",'handle')"
  const enroll = "codex_enroll(" + args + ",'one',now()+interval '1 hour','handle')"
  await db.exec('set role authenticated')
  await assert.rejects(scalar(enroll), /permission denied/)
  await assert.rejects(scalar(read), /permission denied/)
  await assert.rejects(db.query('select * from codex.memberships'), /permission denied/)
  await db.exec('reset role; set role service_role')
  await scalar("codex_challenge('binding','raw')")
  assert.equal(await scalar("codex_consume('binding')"), 'raw')
  assert.equal(await scalar("codex_consume('binding')"), null)
  assert.equal(await scalar(read), null)
  await assert.rejects(scalar(enroll.replace("'one'", "'other'")), /identity/)
  assert.equal(await scalar(enroll), 'pending')
  assert.equal(await scalar(enroll), 'pending')
  await db.exec('reset role')
  assert.equal(await scalar('(select count(*)::int from codex.memberships)'), 1)
  await db.exec("update codex.memberships set role='viewer', ends_at=now()+interval '1 day'")
  assert.equal(await scalar(read), null)
  assert.equal(await scalar(enroll), 'viewer')
  assert.equal(await scalar(read), 'viewer')
  assert.equal(await scalar(read.replace("'handle'", "'different'")), null)
  assert.equal(await scalar(read.replace("'usg'", "'other'")), null)
  assert.equal(await scalar(read.replace("'campus.example'", "'other.example'")), null)
  await db.exec("update codex.memberships set disabled=true")
  assert.equal(await scalar(read), null)
  await db.exec("update codex.memberships set disabled=false, ends_at=now()-interval '1 second'")
  assert.equal(await scalar(read), null)
  await db.exec("update codex.memberships set ends_at=now()+interval '1 day'")
  await scalar("codex_revoke('handle')")
  assert.equal(await scalar(read), null)
  await scalar(enroll)
  await db.exec("update codex.proofs set expires_at=now()-interval '1 second'")
  assert.equal(await scalar(read), null)
  await assert.rejects(scalar(enroll), /duplicate key/)
  await scalar("codex_revoke('handle')")
  await assert.rejects(db.exec("update codex.memberships set role='owner'"), /memberships_role_check/)
  await db.exec("update codex.memberships set role='superadmin'")
  assert.equal(await scalar(read), null)
  assert.equal(await scalar(enroll), 'superadmin')
  assert.equal(await scalar(read), 'superadmin')
  assert.equal(await scalar(read.replace("'usg'", "'other'")), null)
  await db.exec("update codex.memberships set ends_at=now()")
  assert.equal(await scalar(read), null)
  await db.exec("update codex.memberships set ends_at=now()+interval '1 day'")
  await assert.rejects(db.exec("update codex.memberships set role='administrator', ends_at='infinity'"), /memberships_permanent_check/)
  await db.exec("update codex.memberships set ends_at='infinity'")
  assert.equal(await scalar(read), 'superadmin')
  await db.exec("update codex.memberships set disabled=true")
  assert.equal(await scalar(read), null)
  await db.exec("update codex.memberships set disabled=false")
  await db.exec('delete from auth.sessions')
  assert.equal(await scalar(read), null)
})


test('Workspace HTTP flow exchanges the verified credential and keeps tokens server-side', async t => {
  const origin = 'https://codex.example'
  const url = 'https://project.example'
  const env = { ...process.env }
  Object.assign(process.env, { CODEX_ORIGIN: origin, CODEX_AUTH_MODE: 'workspace',
    CODEX_ORGANIZATION: 'usg', GOOGLE_CLIENT_ID: 'web', SSO_ALLOWED_DOMAIN: 'campus.example',
    SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: 'public-test', SUPABASE_SECRET_KEY: 'secret-test' })
  t.after(() => { process.env = env })
  const cookies = new Map<string, string>()
  const post = async (action: string, credential?: string, from = origin) => {
    const req = new NextRequest(origin + '/api/workspace/' + action, {
      method: 'POST', headers: { origin: from, host: 'codex.example', 'content-type': 'application/json',
        cookie: [...cookies].map(([k,v]) => k + '=' + v).join('; ') },
      body: JSON.stringify({ credential }),
    })
    const response = await POST(req, { params: Promise.resolve({ action }) })
    for (const cookie of response.cookies.getAll()) {
      assert.ok(cookie.httpOnly && cookie.secure && cookie.sameSite === 'lax')
      if (cookie.value) cookies.set(cookie.name, cookie.value)
      else cookies.delete(cookie.name)
    }
    return response
  }
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const cert = publicKey.export({ format: 'pem', type: 'spki' })
  const original = OAuth2Client.prototype.getFederatedSignonCertsAsync
  Object.assign(OAuth2Client.prototype, { getFederatedSignonCertsAsync: async () => ({ certs: { local: cert } }) })
  t.after(() => { OAuth2Client.prototype.getFederatedSignonCertsAsync = original })
  const now = Math.floor(Date.now() / 1000)
  const encode = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url')
  const access = [encode({alg:'HS256'}),encode({sub:'person',role:'authenticated',
    aud:'authenticated',iss:url + '/auth/v1',session_id:'session',iat:now,exp:now+3600}), 'dGVzdA'].join('.')
  const user = {id:'person'}
  let challenge = '', exchanged = '', revoked = false
  let binding = '', logoutHash = ''
  let refreshCount = 0, logoutFails = false
  t.mock.method(globalThis, 'fetch', async (input: string, init: RequestInit) => {
    const path = String(input).slice(url.length)
    const body = JSON.parse(String(init.body || '{}'))
    const json = Response.json
    switch (path) {
      case '/rest/v1/rpc/codex_challenge':
        challenge = body.nonce
        binding = body.binding
        return json(null)
      case '/rest/v1/rpc/codex_consume':
        assert.equal(body.binding, binding)
        return json(challenge)
      case '/auth/v1/token?grant_type=id_token':
        assert.equal(body.nonce, challenge)
        assert.equal(body.provider, 'google')
        exchanged = body.id_token
        return json({ access_token: access, refresh_token:'refresh-test', token_type:'bearer', expires_in:3600, user })
      case '/auth/v1/token?grant_type=refresh_token':
        assert.equal(body.refresh_token, 'refresh-test')
        refreshCount++
        return json({ access_token: access, refresh_token:'rotated', token_type:'bearer', expires_in:3600, user })
      case '/auth/v1/user': return json(user)
      case '/rest/v1/rpc/codex_enroll':
        assert.equal(body.subject, 'google-1')
        assert.equal(body.sid, 'session')
        logoutHash = body.handle
        return json('viewer')
      case '/rest/v1/rpc/codex_access':
        assert.equal(body.handle, logoutHash)
        return json('viewer')
      case '/rest/v1/rpc/codex_revoke':
        assert.equal(body.handle, logoutHash)
        revoked = true
        return json(null)
      case '/auth/v1/logout?scope=local': return logoutFails ? json({message:'denied'},{status:403}) : new Response(null, {status:204})
      default: throw Error('Unexpected fixture request ' + path)
    }
  })
  delete process.env.GOOGLE_CLIENT_ID
  assert.equal((await post('challenge')).status, 503)
  process.env.GOOGLE_CLIENT_ID = 'web'
  assert.equal((await post('challenge', undefined, 'https://other.example')).status, 403)
  assert.equal((await post('login', 'no challenge')).status, 400)
  async function login(hd: string) {
    const { nonce } = await (await post('challenge')).json()
    assert.equal(nonce, digest(challenge))
    const body = encode({alg:'RS256',kid:'local'}) + '.' + encode({sub:'google-1',aud:'web',hd,
      email:'one@campus.example',email_verified:true,nonce,iss:'https://accounts.google.com',iat:now,exp:now+600})
    const credential = body + '.' + sign('sha256',Buffer.from(body),privateKey).toString('base64url')
    const response = await post('login',credential)
    return {response,credential}
  }
  assert.equal((await login('wrong.example')).response.status,403)
  assert.equal(exchanged,'')
  const {response,credential} = await login('campus.example')
  assert.equal(response.status,200)
  assert.equal(exchanged,credential)
  assert.deepEqual(await response.json(),{role:'viewer',org:'usg'})
  assert.equal((await post('session')).status,200)
  cookies.set('__Host-codex-access', [encode({alg:'HS256'}),encode({exp:now-60}),'dGVzdA'].join('.'))
  assert.equal((await post('session')).status,200)
  assert.equal(refreshCount,1)
  assert.equal(cookies.get('__Host-codex-refresh'),'rotated')
  assert.equal((await post('logout')).status,200)
  assert.equal(revoked,true)
  assert.equal(cookies.size,0)
  assert.equal((await post('session')).status,401)
  const again = await login('campus.example')
  assert.equal(again.response.status,200)
  revoked = false
  logoutFails = true
  assert.equal((await post('logout')).status,502)
  assert.equal(revoked,true)
  assert.equal(cookies.size,0)
})
