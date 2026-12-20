import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Keep prototype management and unreleased commercial pages isolated.
// The legacy unsigned cookie is never accepted as authentication.
const unavailableRoutes = ['/dashboard','/admin','/home','/explore','/neighborhoods','/tours','/experiences','/activities','/guides','/pricing','/blog']
export function middleware(request: NextRequest) {
  const path=request.nextUrl.pathname
  if(path==='/admin/login') return NextResponse.next()
  if(unavailableRoutes.some(route=>path===route||path.startsWith(route+'/'))) {
    return NextResponse.redirect(new URL(path.startsWith('/admin')||path.startsWith('/dashboard')?'/admin/login':'/today',request.url))
  }
  return NextResponse.next()
}
export const config={matcher:['/dashboard/:path*','/admin/:path*','/home/:path*','/explore/:path*','/neighborhoods/:path*','/tours/:path*','/experiences/:path*','/activities/:path*','/guides/:path*','/pricing/:path*','/blog/:path*']}
