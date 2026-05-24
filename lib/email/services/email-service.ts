import https from 'https'
import { resend, FROM_EMAIL, ADMIN_EMAIL } from '../resend'
import { getTaskAssignedEmailHtml } from '../templates/task-assigned'
import { getTaskAvailableEmailHtml } from '../templates/task-available'
import { getTaskSubmittedEmailHtml } from '../templates/task-submitted'
import { getRevisionRequestedEmailHtml } from '../templates/revision-requested'
import { getTaskApprovedEmailHtml } from '../templates/task-approved'
import { getDeadlineReminderEmailHtml } from '../templates/deadline-reminder'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

interface EmailTaskData {
  id: string
  title: string
  description?: string | null
  deadline?: string | null
}

interface UserData {
  email: string
  full_name?: string | null
}

export class EmailService {
  /**
   * Core execution handler that tracks delivery, prevents duplicates, and implements basic retries
   */
  private static async queueEmailWithRetry(
    supabase: any,
    notificationId: string | null,
    to: string | string[],
    subject: string,
    html: string,
    event: string
  ) {
    // 1. Check for duplicate successful emails if a notification ID is provided
    if (notificationId) {
      const { data: existingLogs } = await supabase
        .from('email_logs')
        .select('id, status')
        .eq('notification_id', notificationId)

      if (existingLogs && existingLogs.some((log: any) => log.status === 'sent' || log.status === 'delivered')) {
        console.log(`[EmailService] Skipping duplicate email for notification ${notificationId}`)
        return
      }
    }

    // 2. Insert Pending Log
    let logId: string | null = null
    try {
      const { data: log } = await supabase
        .from('email_logs')
        .insert({
          notification_id: notificationId,
          event,
          status: 'pending',
          provider: 'resend',
          attempts: 0
        })
        .select('id')
        .single()
      logId = log?.id
    } catch (e) {
      console.error('[EmailService] Failed to create email log:', e)
    }

    // 3. Execute Email Send
    let success = false
    let attempts = 0
    const maxAttempts = 3
    let lastError = ''

    while (attempts < maxAttempts && !success) {
      attempts++
      try {
        const payload = JSON.stringify({
          from: `TaskHub <${FROM_EMAIL}>`,
          to,
          subject,
          html,
        })

        const reqOptions = {
          hostname: 'api.resend.com',
          port: 443,
          path: '/emails',
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload)
          }
        }

        const successResponse = await new Promise<boolean>((resolve, reject) => {
          const req = https.request(reqOptions, (res) => {
            res.on('data', () => {}) // consume data
            res.on('end', () => {
              if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                resolve(true)
              } else {
                reject(new Error(`Resend API Error: Status ${res.statusCode}`))
              }
            })
          })

          req.on('error', (e) => reject(e))
          req.write(payload)
          req.end()
        })

        if (successResponse) {
          success = true
        }
      } catch (err: any) {
        lastError = err.message || 'Unknown error'
        if (attempts < maxAttempts) await new Promise(r => setTimeout(r, 1000))
      }
    }

    // 4. Update Logs & Notification Status
    if (logId) {
      await supabase
        .from('email_logs')
        .update({
          status: success ? 'sent' : 'failed',
          error_message: success ? null : lastError,
          attempts,
          sent_at: success ? new Date().toISOString() : null
        })
        .eq('id', logId)
    }

    if (success && notificationId) {
      await supabase
        .from('notifications')
        .update({ email_sent: true })
        .eq('id', notificationId)
    } else if (!success) {
      console.error(`[EmailService] Failed to send email after ${attempts} attempts. Error: ${lastError}`)
    }
  }

  static async sendTaskAssigned(supabase: any, notificationId: string, task: EmailTaskData, assignee: UserData) {
    if (!assignee.email) return
    const actionUrl = `${SITE_URL}/dashboard/ai-studio/${task.id}`
    const subject = `You received a new task`
    const html = getTaskAssignedEmailHtml(task.title, task.description || '', task.deadline || null, actionUrl)
    
    await this.queueEmailWithRetry(supabase, notificationId, assignee.email, subject, html, 'task_assigned')
  }

  static async sendTaskAvailable(supabase: any, notificationId: string, task: EmailTaskData, assignee: UserData) {
    if (!assignee.email) return
    const actionUrl = `${SITE_URL}/dashboard`
    const subject = `New task available`
    const html = getTaskAvailableEmailHtml(task.title, task.deadline || null, actionUrl)
    
    await this.queueEmailWithRetry(supabase, notificationId, assignee.email, subject, html, 'task_available')
  }

  static async sendTaskSubmitted(supabase: any, notificationId: string, task: EmailTaskData, submitterName: string, notes: string | null) {
    const actionUrl = `${SITE_URL}/dashboard/tasks/${task.id}`
    const subject = `Task submitted for review`
    const html = getTaskSubmittedEmailHtml(task.title, submitterName, notes, actionUrl)
    
    // Sends to the global admin email mapping or creator
    await this.queueEmailWithRetry(supabase, notificationId, ADMIN_EMAIL, subject, html, 'task_submitted')
  }

  static async sendRevisionRequested(supabase: any, notificationId: string, task: EmailTaskData, assignee: UserData, revisionNotes: string) {
    if (!assignee.email) return
    const actionUrl = `${SITE_URL}/dashboard/ai-studio/${task.id}`
    const subject = `Revision requested`
    const html = getRevisionRequestedEmailHtml(task.title, revisionNotes, actionUrl)
    
    await this.queueEmailWithRetry(supabase, notificationId, assignee.email, subject, html, 'revision_requested')
  }

  static async sendTaskApproved(supabase: any, notificationId: string, task: EmailTaskData, assignee: UserData, adminName: string) {
    if (!assignee.email) return
    const actionUrl = `${SITE_URL}/dashboard/tasks/${task.id}`
    const subject = `Task approved`
    const html = getTaskApprovedEmailHtml(task.title, adminName, actionUrl)
    
    await this.queueEmailWithRetry(supabase, notificationId, assignee.email, subject, html, 'task_approved')
  }

  static async sendDeadlineReminder(supabase: any, notificationId: string, task: EmailTaskData, assignee: UserData) {
    if (!assignee.email) return
    const actionUrl = `${SITE_URL}/dashboard/ai-studio/${task.id}`
    const subject = `Task deadline approaching`
    const html = getDeadlineReminderEmailHtml(task.title, task.deadline!, actionUrl)
    
    await this.queueEmailWithRetry(supabase, notificationId, assignee.email, subject, html, 'deadline_reminder')
  }
}
