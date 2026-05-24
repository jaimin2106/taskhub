import { emailShell } from './layout'

export function getTaskSubmittedEmailHtml(taskTitle: string, assigneeName: string, notes: string | null, actionUrl: string): string {
  const notesSection = notes 
    ? `<p><strong>Submission Notes:</strong></p><blockquote style="border-left: 3px solid #7c3aed; padding-left: 12px; margin-left: 0; color: #a1a1aa; font-style: italic;">"${notes}"</blockquote>`
    : ''

  const body = `
    <div class="badge" style="background-color: rgba(6, 182, 212, 0.1); border-color: rgba(6, 182, 212, 0.2); color: #22d3ee;">Task Submitted</div>
    <h1>Task Submitted for Review</h1>
    <p><strong>${assigneeName}</strong> has submitted the task <strong>${taskTitle}</strong> for review.</p>
    <p>All required AI photography outputs have been generated and compiled successfully.</p>
    ${notesSection}
    <p>Please review the generated outputs and approve the task or request a revision:</p>
    <a href="${actionUrl}" class="btn" style="background-color: #06b6d4;">Review Submission</a>
  `
  return emailShell('Task submitted for review — TaskHub', body)
}
