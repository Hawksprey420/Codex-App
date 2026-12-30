import { randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { digest, verifyCredential } from '@/auth/google'

const token = () => randomBytes(32).toString('hex')
const names = ['challenge', 'access', 'refresh', 'logout'] as const
type Name = typeof names[number]

export async function POST(req: NextRequest, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params
  const { CODEX_ORIGIN: origin, GOOGLE_CLIENT_ID: clientId, SSO_ALLOWED_DOMAIN: domain,
    SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key, SUPABASE_SECRET_KEY: secret,
    CODEX_ORGANIZATION: org } = process.env
  const secure = origin?.startsWith('https://') ?? false
  const prefix = secure ? '__Host-codex-' : 'codex-'
  const cookie = (name: Name) => req.cookies.get(prefix + name)?.value
  function reply(status: number, data: object = {}, cookies: Partial<Record<Name, string>> = {}) {
    const res = NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
    for (const name of names) {
      const value = cookies[name]
      if (!value && !cookie(name)) continue
      res.cookies.set(prefix + name, value ?? '', {
        path: '/', httpOnly: true, sameSite: 'lax', secure,
        maxAge: !value ? 0 : name === 'challenge' ? 300 : 3600,
      })
    }
    return res
  }
  if (process.env.CODEX_AUTH_MODE !== 'workspace' || !origin || !clientId || !domain ||
      !org || !url || !key || !secret || (!secure && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))) {
    return reply(503)
  }
  if (req.headers.get('origin') !== origin || req.headers.get('host') !== origin.split('://')[1] ||
      req.headers.get('content-type') !== 'application/json') {
    return new NextResponse(null, { status: 403 })
  }

  try {
    if (url !== new URL(url).origin || origin !== new URL(origin).origin ||
        (!url.startsWith('https://') && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url))) return reply(503)
    const options = { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } }
    const server = createClient(url, secret, options)
    const { auth } = createClient(url, key, options)
    const rpc = async (fn: string, args: Record<string, string>) => {
      const { data, error } = await server.rpc(fn, args)
      if (error) throw new Error('Workspace store unavailable')
      return data
    }
    const access = cookie('access')
    const refresh = cookie('refresh')
    const logout = cookie('logout')
    if (action === 'logout') {
      if (logout) await rpc('codex_revoke', { handle: digest(logout) })
      if (access && (await server.auth.admin.signOut(access, 'local')).error) return reply(502)
      return reply(200)
    }

    if (action === 'challenge') {
      if (access || refresh || logout) return new NextResponse(null, { status: 409 })
      const binding = token()
      const nonce = token()
      await rpc('codex_challenge', { binding: digest(binding), nonce })
      return reply(200, { clientId, nonce: digest(nonce), domain }, { challenge: binding })
    }

    const login = action === 'login'
    if (!login && action !== 'session') return reply(404)
    let identity
    let session
    if (login) {
      const binding = cookie('challenge')
      if (!binding || Number(req.headers.get('content-length')) > 16384) return reply(400)
      const nonce = await rpc('codex_consume', { binding: digest(binding) })
      const credential = (await req.json().catch(() => null))?.credential
      if (!nonce || typeof credential !== 'string' || credential.length > 12000) return reply(400)
      try {
        identity = await verifyCredential(credential, nonce, clientId, domain)
      } catch {
        return reply(403)
      }
      const result = await auth.signInWithIdToken({ provider: 'google', token: credential, nonce })
      if (result.error || !result.data.session) return reply(403)
      session = result.data.session
    } else {
      if (!access || !refresh || !logout) return reply(401)
      const result = await auth.setSession({ access_token: access, refresh_token: refresh })
      if (result.error || !result.data.session) return reply(401)
      session = result.data.session
    }

    const { data, error } = await auth.getClaims(session.access_token)
    const claims = data?.claims
    if (error || !claims || claims.iss !== url + '/auth/v1' || claims.aud !== 'authenticated' ||
        !claims.session_id || claims.sub !== session.user.id || claims.role !== 'authenticated') {
      return reply(403)
    }
    const handle = identity ? token() : logout
    if (!handle) return reply(401)
    const args = { uid: claims.sub, sid: claims.session_id, domain, org, handle: digest(handle) }
    const role = identity
      ? await rpc('codex_enroll', { ...args, subject: identity.sub, expires: identity.expires })
      : await rpc('codex_access', args)
    if (!role || role === 'pending' || role === 'denied') {
      await auth.signOut({ scope: 'local' })
      return role === 'pending' ? reply(202, { pending: true }) : reply(403)
    }
    return reply(200, { role, org }, {
      access: session.access_token, refresh: session.refresh_token, logout: handle,
    })
  } catch {
    // Provider exceptions can contain the submitted credential.
    return reply(503)
  }
}
