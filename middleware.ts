import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/supabase'
import type { Profile } from '@/types/supabase'

// Routes that authenticated users should not access
const AUTH_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password', '/verify']
const ADMIN_AUTH_ROUTES = ['/admin/login']

// Routes that require authentication
const PROTECTED_PREFIXES = ['/dashboard']
const ADMIN_PROTECTED_PREFIXES = ['/dashboard/admin']

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: Do NOT add any logic between createServerClient and getUser().
  // A simple mistake here will make it impossible to keep sessions refreshed.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  const isAdminProtected = ADMIN_PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(route + '/'))
  const isAdminAuthRoute = ADMIN_AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(route + '/'))

  // 1. Unauthenticated user trying to access protected routes
  if (!user && isProtected) {
    const url = request.nextUrl.clone()
    // If trying to access admin dashboard, redirect to admin login
    if (isAdminProtected) {
      url.pathname = '/admin/login'
    } else {
      url.pathname = '/login'
    }
    url.searchParams.set('redirectedFrom', pathname)
    return NextResponse.redirect(url)
  }

  // 2. Role-based access control for admin routes
  if (user && isAdminProtected) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single() as { data: Pick<Profile, 'role'> | null; error: unknown }

    if (profile?.role !== 'admin') {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      return NextResponse.redirect(url)
    }
  }

  // 3. Authenticated user trying to access auth pages → redirect to their dashboard
  if (user && (isAuthRoute || isAdminAuthRoute)) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single() as { data: Pick<Profile, 'role'> | null; error: unknown }

    const url = request.nextUrl.clone()
    url.pathname = profile?.role === 'admin' ? '/dashboard/admin' : '/dashboard'
    url.search = ''
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
