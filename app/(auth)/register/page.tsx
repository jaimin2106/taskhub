import { RegisterForm } from '@/components/auth/register-form'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Create account — TaskHub',
  description: 'Create your TaskHub account.',
}

export default function RegisterPage() {
  return <RegisterForm />
}
