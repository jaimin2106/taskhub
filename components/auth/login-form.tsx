'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AuthMessage } from '@/components/auth/auth-message'
import { OAuthButtons } from '@/components/auth/oauth-buttons'
import { cn } from '@/lib/utils'
import type { Profile } from '@/types/supabase'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
})

type LoginFormData = z.infer<typeof loginSchema>

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState('')
  const [serverMessage, setServerMessage] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { rememberMe: false },
  })

  useEffect(() => {
    const urlError = searchParams.get('error')
    const urlMessage = searchParams.get('message')

    if (urlError === 'auth_callback_error') {
      // Use the specific message if available, otherwise show a generic one
      setServerError(urlMessage || 'Authentication failed. Please try again.')
    } else if (urlError === 'oauth_error') {
      setServerError(urlMessage || 'OAuth sign-in was cancelled or failed. Please try again.')
    }

    if (urlMessage === 'check_email') setServerMessage('Password reset link sent — check your email.')
    if (urlMessage === 'password_updated') setServerMessage('Password updated. Please sign in.')
  }, [searchParams])

  async function onSubmit(data: LoginFormData) {
    setServerError('')
    const supabase = createClient()

    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })

    if (error) {
      setServerError(error.message)
      return
    }

    // Fetch role for redirect
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single() as { data: Pick<Profile, 'role'> | null; error: unknown }

      const redirectedFrom = searchParams.get('redirectedFrom')
      const dest = redirectedFrom ?? (profile?.role === 'admin' ? '/dashboard/admin' : '/dashboard')
      router.push(dest)
      router.refresh()
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      {/* ── Left branding panel (desktop only) ── */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 border-r border-white/[0.06]">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 7L5.5 10.5L12 3.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="text-sm font-semibold text-foreground">TaskHub</span>
        </Link>

        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground leading-snug">
              AI-powered product<br />photography workflows.
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
              Generate, review, and approve product images at scale — built for creative operations teams.
            </p>
          </div>

          <div className="space-y-3">
            {[
              'Generate 8 product scenes in seconds',
              'Structured approval workflows',
              'Real-time generation queue',
            ].map((point) => (
              <div key={point} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/70 shrink-0" />
                {point}
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted-foreground/50">
          &copy; {new Date().getFullYear()} TaskHub
        </p>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-10 lg:px-12">
        {/* Mobile logo */}
        <div className="flex lg:hidden items-center gap-2 mb-8">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 7L5.5 10.5L12 3.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="text-sm font-semibold text-foreground">TaskHub</span>
        </div>

        <div className="w-full max-w-[420px] space-y-6">
          {/* Header */}
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold text-foreground tracking-tight">
              Sign in to TaskHub
            </h1>
            <p className="text-sm text-muted-foreground">
              Welcome back. Enter your details below.
            </p>
          </div>

          {/* Server messages */}
          {serverError && <AuthMessage message={serverError} variant="error" />}
          {serverMessage && <AuthMessage message={serverMessage} variant="success" />}

          {/* OAuth */}
          <OAuthButtons />

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/[0.08]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-background px-3 text-muted-foreground">or continue with email</span>
            </div>
          </div>

          {/* Form */}
          <form id="login-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-sm font-medium text-foreground">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                {...register('email')}
                className={cn(
                  'w-full rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 transition-colors outline-none',
                  'focus:border-primary/50 focus:ring-1 focus:ring-primary/20',
                  errors.email && 'border-destructive/50'
                )}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-sm font-medium text-foreground">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register('password')}
                  className={cn(
                    'w-full rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 pr-10 text-sm text-foreground placeholder:text-muted-foreground/50 transition-colors outline-none',
                    'focus:border-primary/50 focus:ring-1 focus:ring-primary/20',
                    errors.password && 'border-destructive/50'
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password.message}</p>
              )}
            </div>

            {/* Remember me */}
            <div className="flex items-center gap-2.5">
              <input
                id="login-remember"
                type="checkbox"
                {...register('rememberMe')}
                className="h-4 w-4 rounded border-white/20 bg-white/[0.04] accent-primary cursor-pointer"
              />
              <label htmlFor="login-remember" className="text-sm text-muted-foreground cursor-pointer select-none">
                Remember me
              </label>
            </div>

            {/* Submit */}
            <button
              id="login-submit"
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          {/* Footer link */}
          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="font-medium text-foreground hover:text-primary transition-colors">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
