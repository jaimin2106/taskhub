import { emailShell } from './layout'

export function getRevisionRequestedEmailHtml(taskTitle: string, feedbackNotes: string, actionUrl: string): string {
  const body = `
    <div class="badge" style="background-color: rgba(245, 158, 11, 0.1); border-color: rgba(245, 158, 11, 0.2); color: #fbbf24;">Revision Requested</div>
    <h1>Revision Requested</h1>
    <p>Your submission for <strong>${taskTitle}</strong> requires a few adjustments before it can be accepted.</p>
    <p><strong>Feedback & Instructions:</strong></p>
    <blockquote style="border-left: 3px solid #f59e0b; padding-left: 12px; margin-left: 0; color: #a1a1aa; font-style: italic;">
      "${feedbackNotes}"
    </blockquote>
    <p>Click below to return to the AI Studio and make the requested updates:</p>
    <a href="${actionUrl}" class="btn" style="background-color: #f59e0b;">Continue Working</a>
  `
  return emailShell('Revision requested — TaskHub', body)
}
