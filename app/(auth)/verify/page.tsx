import Link from 'next/link'
import { Mail } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Verify your email — TaskHub',
  description: 'Check your email to verify your TaskHub account.',
}

export default function VerifyPage() {
  return (
    <div className="space-y-6 text-center">
      <div className="flex flex-col items-center gap-4 py-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 border border-primary/20">
          <Mail className="h-6 w-6 text-primary" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-semibold text-foreground tracking-tight">
            Check your email
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">
            We&apos;ve sent you a verification link. Click it to activate your account and get started.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-4 py-3 text-left">
        <p className="text-xs text-muted-foreground leading-relaxed">
          <span className="text-foreground font-medium">Didn&apos;t receive it?</span>{' '}
          Check your spam or promotions folder. The link expires in 24 hours.
        </p>
      </div>

      <p className="text-sm text-muted-foreground">
        Wrong email?{' '}
        <Link
          href="/register"
          className="font-medium text-foreground hover:text-primary transition-colors"
        >
          Start over
        </Link>
        {' '}·{' '}
        <Link
          href="/login"
          className="font-medium text-foreground hover:text-primary transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}
