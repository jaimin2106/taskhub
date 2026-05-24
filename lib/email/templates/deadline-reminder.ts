import { emailShell } from './layout'

export function getDeadlineReminderEmailHtml(taskTitle: string, deadlineStr: string, actionUrl: string): string {
  const timeStr = new Date(deadlineStr).toLocaleDateString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  const body = `
    <div class="badge" style="background-color: rgba(239, 68, 68, 0.1); border-color: rgba(239, 68, 68, 0.2); color: #f87171;">Deadline Approaching</div>
    <h1>Task Deadline Reminder</h1>
    <p>This is a reminder that the task <strong>${taskTitle}</strong> is due in less than 24 hours.</p>
    <p><strong>Deadline:</strong> ${timeStr}</p>
    <p>Please make sure to complete and submit all required AI photography outputs on time:</p>
    <a href="${actionUrl}" class="btn" style="background-color: #ef4444;">Complete Task</a>
  `
  return emailShell('Task deadline approaching — TaskHub', body)
}
