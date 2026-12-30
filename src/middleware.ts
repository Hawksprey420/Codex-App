import { NextResponse, type NextRequest } from 'next/server'

export function middleware(req: NextRequest) {
  if (process.env.CODEX_AUTH_MODE === 'workspace' && req.nextUrl.pathname !== '/login') {
    return NextResponse.redirect(new URL('/login', process.env.CODEX_ORIGIN || req.url), 303)
  }
}

export const config = { matcher: ['/((?!api/workspace/|_next/|favicon.ico).*)'] }
