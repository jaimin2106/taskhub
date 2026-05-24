'use client'

import { cn } from '@/lib/utils'
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react'

type Variant = 'error' | 'success' | 'info'

interface AuthMessageProps {
  message: string
  variant?: Variant
  className?: string
}

const icons = {
  error: XCircle,
  success: CheckCircle2,
  info: AlertCircle,
}

const styles = {
  error: 'bg-destructive/10 border-destructive/20 text-destructive',
  success: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  info: 'bg-primary/10 border-primary/20 text-primary',
}

export function AuthMessage({ message, variant = 'error', className }: AuthMessageProps) {
  if (!message) return null
  const Icon = icons[variant]

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm',
        styles[variant],
        className
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="leading-snug">{message}</span>
    </div>
  )
}
