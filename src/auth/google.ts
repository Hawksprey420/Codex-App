import { createHash } from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'

const google = new OAuth2Client()

export function digest(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

export async function verifyCredential(
  idToken: string, nonce: string, audience: string, domain: string, verifier = google,
) {
  const ticket = await verifier.verifyIdToken({ idToken, audience })
  const p = ticket.getPayload()
  if (!domain || !audience || !nonce || !p?.sub || typeof p.sub !== 'string' ||
      p.hd !== domain || p.email_verified !== true || !p.email ||
      p.nonce !== digest(nonce) || !Number.isFinite(p.exp) || p.exp * 1000 <= Date.now() ||
      (p.azp && p.azp !== audience)) {
    throw new Error('Invalid Workspace credential')
  }
  return { sub: p.sub, expires: new Date(p.exp * 1000).toISOString() }
}
