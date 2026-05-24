'use server'

import { EmailService } from './email/services/email-service'
import { createClient } from './supabase/server'

export async function triggerTaskAssignedEmail(notificationId: string, task: any, assignee: any) {
  const supabase = await createClient()
  await EmailService.sendTaskAssigned(supabase, notificationId, task, assignee)
}

export async function triggerTaskAvailableEmail(notificationId: string, task: any, assignee: any) {
  const supabase = await createClient()
  await EmailService.sendTaskAvailable(supabase, notificationId, task, assignee)
}

export async function triggerTaskSubmittedEmail(notificationId: string, task: any, submitterName: string, notes: string | null) {
  const supabase = await createClient()
  await EmailService.sendTaskSubmitted(supabase, notificationId, task, submitterName, notes)
}

export async function triggerRevisionRequestedEmail(notificationId: string, task: any, assignee: any, notes: string) {
  const supabase = await createClient()
  await EmailService.sendRevisionRequested(supabase, notificationId, task, assignee, notes)
}

export async function triggerTaskApprovedEmail(notificationId: string, task: any, assignee: any, adminName: string) {
  const supabase = await createClient()
  await EmailService.sendTaskApproved(supabase, notificationId, task, assignee, adminName)
}

export async function triggerDeadlineReminderEmail(notificationId: string, task: any, assignee: any) {
  const supabase = await createClient()
  await EmailService.sendDeadlineReminder(supabase, notificationId, task, assignee)
}
