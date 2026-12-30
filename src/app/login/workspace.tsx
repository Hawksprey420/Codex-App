'use client'

import Script from 'next/script'
import { useEffect, useRef, useState } from 'react'
import { Package } from 'lucide-react'
import { Button } from '@/components/ui/button'

type GoogleIdentity = {
  initialize(options: { client_id: string; nonce: string; hd: string;
    callback: (response: { credential: string }) => void }): void
  renderButton(target: HTMLElement, options: { theme: string; size: string }): void
}

async function request(action: string, credential?: string) {
  return fetch('/api/workspace/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential }),
  })
}

export default function Workspace() {
  const button = useRef<HTMLDivElement>(null)
  const started = useRef(false)
  const [challenge, setChallenge] = useState<{ clientId: string; nonce: string; domain: string }>()
  const [message, setMessage] = useState('Checking your session…')
  const [active, setActive] = useState(false)
  const [retry, setRetry] = useState(false)

  function failure() {
    setActive(false)
    setChallenge(undefined)
    setRetry(true)
    setMessage('Workspace sign-in is unavailable. Check the connection or contact your administrator.')
  }

  async function showSession(response: Response) {
    setChallenge(undefined)
    if (response.status === 200) {
      const { org, role } = await response.json()
      setActive(true)
      setMessage('Signed in to ' + org + ' as ' + role + '. Inventory migration is pending.')
    } else if (response.status === 202) {
      setMessage('Your access request is pending. Sign in again after approval.')
      setRetry(true)
    } else if (response.status === 403 || response.status === 400) {
      setMessage('Access denied or sign-in expired. Use your approved university account.')
      setRetry(true)
      setActive(false)
    } else failure()
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    async function start() {
      const session = await request('session')
      if (session.status !== 401) return showSession(session)
      const response = await request('challenge')
      if (!response.ok) return failure()
      setChallenge(await response.json())
      setMessage('Use your university Google account.')
    }
    start().catch(failure)
  }, [])

  function renderGoogle() {
    const google = (window as Window & { google?: { accounts: { id: GoogleIdentity } } }).google
    if (!challenge || !button.current || !google) return failure()
    google.accounts.id.initialize({
      client_id: challenge.clientId, nonce: challenge.nonce, hd: challenge.domain,
      callback: ({ credential }) => {
        setMessage('Verifying your account…')
        setChallenge(undefined)
        request('login', credential).then(showSession).catch(failure)
      },
    })
    google.accounts.id.renderButton(button.current, { theme: 'outline', size: 'large' })
  }

  async function signOut() {
    const res = await request('logout')
    if (res.ok) window.location.reload()
    else {
      setActive(false)
      setRetry(true)
      setMessage('Sign-out could not be confirmed. Close this browser and contact your administrator.')
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-muted/40 p-5">
      <section className="w-full max-w-sm space-y-5 rounded-xl border bg-card p-7 shadow-sm">
        <Package aria-hidden className="size-10 rounded-lg bg-primary p-2 text-primary-foreground" />
        <div>
          <p className="text-sm font-semibold">Codex · PalSU-USG</p>
          <h1 className="mt-1 text-2xl font-bold">{active ? 'Workspace access' : 'Staff sign-in'}</h1>
        </div>
        <p role="status" className="text-sm text-muted-foreground">{message}</p>
        {challenge && <>
          <div ref={button} />
          <Script src="https://accounts.google.com/gsi/client" onReady={renderGoogle} onError={failure} />
        </>}
        {active && <Button onClick={() => signOut().catch(failure)}>Sign out</Button>}
        {retry && <Button onClick={() => window.location.reload()}>Try again</Button>}
      </section>
    </main>
  )
}
