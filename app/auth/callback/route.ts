import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/supabase'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')
  const next = searchParams.get('next') ?? '/dashboard'

  // OAuth provider returned an explicit error (e.g. user denied GitHub access)
  if (error) {
    const params = new URLSearchParams({
      error: 'oauth_error',
      message: errorDescription ?? error,
    })
    return NextResponse.redirect(`${origin}/login?${params}`)
  }

  if (code) {
    const supabase = await createClient()
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

    if (!exchangeError) {
      // Fetch user and their role for the correct redirect
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single() as { data: Pick<Profile, 'role'> | null; error: unknown }

        const redirectPath = profile?.role === 'admin' ? '/dashboard/admin' : next
        return NextResponse.redirect(`${origin}${redirectPath}`)
      }
    }

    // Code exchange failed (expired code, invalid PKCE, etc.)
    console.error('[auth/callback] Code exchange failed:', exchangeError?.message)
    const params = new URLSearchParams({
      error: 'auth_callback_error',
      message: exchangeError?.message ?? 'Session exchange failed. Please try signing in again.',
    })
    return NextResponse.redirect(`${origin}/login?${params}`)
  }

  // No code and no error — something unexpected
  return NextResponse.redirect(`${origin}/login?error=auth_callback_error`)
}
