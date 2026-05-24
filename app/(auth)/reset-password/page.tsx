import { ResetPasswordForm } from '@/components/auth/reset-password-form'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Reset password — TaskHub',
  description: 'Set a new password for your TaskHub account.',
}

export default function ResetPasswordPage() {
  return <ResetPasswordForm />
}
