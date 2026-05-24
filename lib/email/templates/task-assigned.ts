import { emailShell } from './layout'

export function getTaskAssignedEmailHtml(taskTitle: string, taskDesc: string, deadlineStr: string | null, actionUrl: string): string {
  const deadlineSection = deadlineStr 
    ? `<p><strong>Deadline:</strong> ${new Date(deadlineStr).toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>`
    : ''

  const body = `
    <div class="badge">Task Assigned</div>
    <h1>New Task Assignment</h1>
    <p>You have been assigned a new task: <strong>${taskTitle}</strong>.</p>
    <p style="font-style: italic;">"${taskDesc || 'No description provided.'}"</p>
    ${deadlineSection}
    <p>Please click the link below to open the task in your AI Studio and begin generation:</p>
    <a href="${actionUrl}" class="btn">Open Task</a>
  `
  return emailShell('You received a new task — TaskHub', body)
}
