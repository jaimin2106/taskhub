import { emailShell } from './layout'

export function getTaskAvailableEmailHtml(taskTitle: string, deadlineStr: string | null, actionUrl: string): string {
  const deadlineSection = deadlineStr 
    ? `<p><strong>Deadline:</strong> ${new Date(deadlineStr).toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>`
    : ''

  const body = `
    <div class="badge" style="background-color: rgba(6, 182, 212, 0.1); border-color: rgba(6, 182, 212, 0.2); color: #22d3ee;">Broadcast Task</div>
    <h1>New Task Available</h1>
    <p>A new task is available to claim: <strong>${taskTitle}</strong>.</p>
    ${deadlineSection}
    <p>Please click the link below to view and claim the task before it's taken:</p>
    <a href="${actionUrl}" class="btn" style="background-color: #06b6d4;">Claim Task</a>
  `
  return emailShell('New task available — TaskHub', body)
}
