'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, LoaderCircle, ShieldAlert } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AuthMessage } from '@/components/auth/auth-message'
import { OAuthButtons } from '@/components/auth/oauth-buttons'
import { cn } from '@/lib/utils'
import type { Profile } from '@/types/supabase'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type LoginFormData = z.infer<typeof loginSchema>

export function AdminLoginForm() {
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
  })

  useEffect(() => {
    const urlError = searchParams.get('error')
    const urlMessage = searchParams.get('message')
    if (urlError === 'auth_callback_error') setServerError('Authentication failed. Please try again.')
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

      if (profile?.role !== 'admin') {
        // If they are not an admin, we should sign them out immediately and throw an error.
        await supabase.auth.signOut()
        setServerError('Access denied: You do not have administrative privileges.')
        return
      }

      const redirectedFrom = searchParams.get('redirectedFrom')
      const dest = redirectedFrom ?? '/dashboard/admin'
      router.push(dest)
      router.refresh()
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col justify-center items-center p-6 selection:bg-violet-600/30 selection:text-white">
      <div className="w-full max-w-[400px] space-y-8 animate-in fade-in zoom-in-95 duration-500">
        
        {/* Header section */}
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 rounded-xl border border-white/[0.08] bg-zinc-900/50 flex items-center justify-center shadow-2xl backdrop-blur-md">
            <svg width="20" height="20" viewBox="0 0 14 14" fill="none">
              <path d="M2 7L5.5 10.5L12 3.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="space-y-1 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-50">TaskHub Operations</h1>
            <p className="text-sm text-zinc-400">Sign in to your admin console.</p>
          </div>
        </div>

        {/* Security Notice */}
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-200/80 leading-relaxed">
            This area is restricted to authorized operations personnel. All activities are monitored and logged.
          </p>
        </div>

        {/* Server messages */}
        {serverError && <AuthMessage message={serverError} variant="error" />}
        {serverMessage && <AuthMessage message={serverMessage} variant="success" />}

        {/* Form Container */}
        <div className="bg-zinc-900/40 border border-white/[0.06] rounded-2xl p-6 md:p-8 backdrop-blur-xl shadow-2xl">
          <form id="admin-login-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            
            {/* Email */}
            <div className="space-y-2">
              <label htmlFor="login-email" className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                Admin Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="ops@company.com"
                {...register('email')}
                className={cn(
                  'w-full rounded-xl border border-white/10 bg-zinc-950/50 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 transition-all outline-none',
                  'focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20',
                  errors.email && 'border-red-500/50 focus:border-red-500/50 focus:ring-red-500/20'
                )}
              />
              {errors.email && (
                <p className="text-xs text-red-400 font-medium">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                  Password
                </label>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register('password')}
                  className={cn(
                    'w-full rounded-xl border border-white/10 bg-zinc-950/50 px-4 py-3 pr-10 text-sm text-zinc-100 placeholder:text-zinc-600 transition-all outline-none',
                    'focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20',
                    errors.password && 'border-red-500/50 focus:border-red-500/50 focus:ring-red-500/20'
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-400 font-medium">{errors.password.message}</p>
              )}
            </div>

            {/* Submit */}
            <button
              id="login-submit"
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-white text-zinc-950 px-4 py-3 text-sm font-bold transition-all hover:bg-zinc-200 disabled:opacity-60 disabled:cursor-not-allowed mt-4 shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_25px_rgba(255,255,255,0.2)]"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Authenticating…
                </>
              ) : (
                'Access Dashboard'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/[0.06]" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-wider">
              <span className="bg-zinc-900/40 px-3 text-zinc-500 backdrop-blur-xl">Or authenticate via</span>
            </div>
          </div>

          {/* OAuth */}
          <OAuthButtons />
        </div>
      </div>
    </div>
  )
}
