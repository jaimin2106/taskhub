import { emailShell } from './layout'

export function getTaskApprovedEmailHtml(taskTitle: string, adminName: string, actionUrl: string): string {
  const body = `
    <div class="badge" style="background-color: rgba(34, 197, 94, 0.1); border-color: rgba(34, 197, 94, 0.2); color: #4ade80;">Task Approved</div>
    <h1>Congratulations! Your Task is Accepted</h1>
    <p>Your submission for <strong>${taskTitle}</strong> has been reviewed and approved by <strong>${adminName}</strong>.</p>
    <p>The deliverables have been locked and compiled into the product showcase gallery.</p>
    <a href="${actionUrl}" class="btn" style="background-color: #22c55e;">View Task</a>
  `
  return emailShell('Task approved — TaskHub', body)
}
