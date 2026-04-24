import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth'

const PROTECTED_API_ROUTES = ['/api/reports', '/api/threshold']
const PROTECTED_PAGES = ['/admin']

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isProtectedAPI = PROTECTED_API_ROUTES.some((r) => pathname.startsWith(r))
  const isProtectedPage = PROTECTED_PAGES.some((r) => pathname.startsWith(r))

  if (!isProtectedAPI && !isProtectedPage) return NextResponse.next()

  const token = request.cookies.get('auth_token')?.value
    ?? request.headers.get('authorization')?.replace('Bearer ', '')

  if (!token) {
    if (isProtectedAPI) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  const payload = verifyToken(token)
  if (!payload) {
    if (isProtectedAPI) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }
    const loginUrl = new URL('/login', request.url)
    return NextResponse.redirect(loginUrl)
  }

  // Attach user info via request headers for API routes
  const headers = new Headers(request.headers)
  headers.set('x-user-id', payload.userId)
  headers.set('x-user-role', payload.role)

  return NextResponse.next({ request: { headers } })
}

export const config = {
  matcher: ['/api/reports/:path*', '/api/threshold/:path*', '/admin/:path*'],
}
