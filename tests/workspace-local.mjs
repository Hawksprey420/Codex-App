import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createClient } from '@supabase/supabase-js'

// Read only the disposable CLI stack's status, never the application's .env.
const config = JSON.parse(readFileSync(0, 'utf8').replace(/^\uFEFF/, ''))
assert.equal(config.API_URL, 'http://127.0.0.1:37321')
function client(key, token) {
  assert.ok(key)
  return createClient(config.API_URL, key, {
    accessToken: token ? async () => token : undefined,
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (url, init) => fetch(url, { ...init, redirect: 'error' }) },
  })
}

function ok({ data, error }) {
  assert.ifError(error)
  return data
}

test('direct Auth sessions rotate but cannot read private evidence or call Codex RPCs', async t => {
  const server = client(config.SECRET_KEY)
  const anon = client(config.PUBLISHABLE_KEY)
  const user = client(config.PUBLISHABLE_KEY)
  const bucket = 'codex-check-' + randomUUID()
  const email = bucket + '@example.test'
  const password = randomUUID()
  const path = 'fixture.txt'
  const storage = server.storage.from(bucket)

  const account = ok(await server.auth.admin.createUser({ email, password, email_confirm: true }))
  t.after(async () => { ok(await server.auth.admin.deleteUser(account.user.id)) })
  ok(await server.storage.createBucket(bucket, { public: false }))
  t.after(async () => {
    ok(await storage.remove([path, 'other.txt']))
    ok(await server.storage.deleteBucket(bucket))
  })
  ok(await storage.upload(path, 'synthetic', { contentType: 'text/plain' }))
  assert.equal(await ok(await storage.download(path)).text(), 'synthetic')

  async function denied(actor) {
    const rpc = await actor.rpc('codex_consume', { binding: bucket })
    assert.equal(rpc.error?.code, '42501')
    const files = actor.storage.from(bucket)
    for (const result of [await files.download(path), await files.createSignedUrl(path, 60),
      await files.upload('other.txt', 'denied')]) {
      assert.equal(result.data, null)
      assert.ok([400, 401, 403, 404].includes(Number(result.error?.status)), 'expected Storage denial')
    }
    assert.deepEqual(ok(await files.list()), [])
  }

  await denied(anon)
  const initial = ok(await user.auth.signInWithPassword({ email, password })).session
  // Use a fixed bearer for probes so the SDK cannot rotate a short-lived session early.
  await denied(client(config.PUBLISHABLE_KEY, initial.access_token))
  const claims = async session => ok(await user.auth.getClaims(session.access_token)).claims
  const before = await claims(initial)
  const wait = initial.expires_at * 1000 - Date.now() + 1500
  assert.ok(wait > 0 && wait < 100000, 'use a disposable stack with 90-second JWTs')
  await new Promise(resolve => setTimeout(resolve, wait))
  const next = client(config.PUBLISHABLE_KEY)
  const renewed = ok(await next.auth.setSession(initial)).session
  assert.ok(renewed.refresh_token && renewed.refresh_token !== initial.refresh_token)
  const after = await claims(renewed)
  assert.ok(before.session_id && before.session_id === after.session_id)
  assert.equal(after.sub, account.user.id)
  assert.ok(after.exp > before.exp)
  const check = { uid: after.sub, sid: after.session_id, domain: 'example.test', org: 'test', handle: bucket }
  assert.equal(ok(await server.rpc('codex_access', check)), null)
  await denied(client(config.PUBLISHABLE_KEY, renewed.access_token))
  ok(await next.auth.signOut({ scope: 'local' }))
  const retry = await anon.auth.refreshSession({ refresh_token: renewed.refresh_token })
  assert.ok(retry.error && retry.error.status === 400)
  assert.equal(retry.data.session, null)
})
