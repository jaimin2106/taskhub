import { Suspense } from 'react'
import { AdminLoginForm } from '@/components/auth/admin-login-form'

export const metadata = {
  title: 'Admin Console — TaskHub',
  description: 'Sign in to the TaskHub administrative console.',
}

export default function AdminLoginPage() {
  return (
    <Suspense>
      <AdminLoginForm />
    </Suspense>
  )
}
