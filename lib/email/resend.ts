import { Resend } from 'resend'

// Initialize Resend with safe fallback
export const resend = new Resend(process.env.RESEND_API_KEY || 're_mock_key')
export const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'
export const ADMIN_EMAIL = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.RESEND_FROM_EMAIL || 'admin@taskhub.local'

export interface EmailPayload {
  to: string | string[]
  subject: string
  html: string
}
