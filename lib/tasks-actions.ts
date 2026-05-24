import {
  triggerTaskAssignedEmail,
  triggerTaskAvailableEmail,
  triggerTaskSubmittedEmail,
  triggerRevisionRequestedEmail,
  triggerTaskApprovedEmail
} from './email-actions'
import type { Task, TaskStatus, Profile, GeneratedImage, AppNotification, AuditLog } from '@/types/supabase'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

// Helper to log audit trails
export async function logAudit(
  supabase: any,
  actorId: string | null,
  entity: string,
  action: string,
  metadata: Record<string, any> = {}
) {
  try {
    await supabase.from('audit_logs').insert({
      actor_id: actorId,
      entity,
      action,
      metadata,
    })
  } catch (error) {
    console.error('Audit log failure:', error)
  }
}

// Helper to create notifications
export async function createNotification(
  supabase: any,
  userId: string,
  type: AppNotification['type'],
  title: string,
  message: string,
  actionUrl: string | null = null
) {
  try {
    const id = generateUUID()
    const { error } = await supabase
      .from('notifications')
      .insert({
        id,
        user_id: userId,
        type,
        title,
        message,
        action_url: actionUrl,
        is_read: false,
      })

    if (error) throw error
    return id
  } catch (error: any) {
    console.error('Notification creation failure:', error?.message || error, error)
    return null
  }
}

// Validate task lifecycle transitions
export function isValidTransition(from: TaskStatus, to: TaskStatus): boolean {
  if (from === 'accepted') return false // Accepted is locked!
  
  switch (from) {
    case 'pending':
      return to === 'assigned'
    case 'assigned':
      return to === 'in_progress' || to === 'submitted'
    case 'in_progress':
      return to === 'submitted'
    case 'submitted':
      return to === 'accepted' || to === 'revision_requested'
    case 'revision_requested':
      return to === 'in_progress' || to === 'submitted'
    default:
      return false
  }
}

// Get user profile details
async function getProfile(supabase: any, userId: string): Promise<Profile | null> {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
  return data
}

// Business Action: Create Task (Admin only)
export async function createTask(
  supabase: any,
  actorId: string,
  taskData: {
    title: string
    description?: string
    product_image_url?: string
    assigned_to?: string | null
    status?: TaskStatus
    deadline?: string | null
  }
) {
  const isAssigned = !!taskData.assigned_to
  const isBroadcast = taskData.status === 'broadcast'
  const status: TaskStatus = taskData.status || (isAssigned ? 'assigned' : 'pending')

  const { data: task, error } = await supabase
    .from('tasks')
    .insert({
      title: taskData.title,
      description: taskData.description || null,
      product_image_url: taskData.product_image_url || null,
      assigned_to: taskData.assigned_to || null,
      created_by: actorId,
      status,
      deadline: taskData.deadline || null,
    })
    .select()
    .single() as { data: Task | null; error: any }

  if (error) throw new Error(error.message)
  if (!task) throw new Error('Task creation returned empty')

  // Log audit
  await logAudit(supabase, actorId, 'task', 'created', { task_id: task.id, title: task.title })

  // ── Specific assignment: notify the assigned user ──────────────
  if (isAssigned && taskData.assigned_to) {
    const assignedUser = await getProfile(supabase, taskData.assigned_to)
    if (assignedUser) {
      const actionUrl = `${SITE_URL}/dashboard/ai-studio/${task.id}`
      
      // In-app Notification
      const notificationId = await createNotification(
        supabase,
        taskData.assigned_to,
        'task_assigned',
        'New Task Assigned',
        `You received a new task: "${task.title}"`,
        actionUrl
      )

      // Email Notification
      if (notificationId) {
        await triggerTaskAssignedEmail(
          notificationId,
          { id: task.id, title: task.title, description: task.description, deadline: task.deadline },
          { email: assignedUser.email, full_name: assignedUser.full_name }
        )
      }

      // Log assignment audit
      await logAudit(supabase, actorId, 'task', 'assigned', {
        task_id: task.id,
        assignee_id: taskData.assigned_to,
        assignee_email: assignedUser.email,
      })
    }
  }

  // ── Broadcast: notify ALL non-admin users that a task is available ──
  if (isBroadcast) {
    const { data: allUsers } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .eq('role', 'user') as { data: Profile[] | null }

    if (allUsers && allUsers.length > 0) {
      await Promise.allSettled(
        allUsers.map(async (u) => {
          const notifId = await createNotification(
            supabase,
            u.id,
            'task_assigned',
            'New Task Available',
            `A new task is available to claim: "${task.title}"`,
            `${SITE_URL}/dashboard`
          )
          if (notifId) {
            await triggerTaskAvailableEmail(
              notifId,
              { id: task.id, title: task.title, deadline: task.deadline },
              { email: u.email, full_name: u.full_name }
            )
          }
        })
      )
    }
  }

  return task
}

// Business Action: Claim a Broadcast Task (User only)
export async function claimTask(
  supabase: any,
  userId: string,
  taskId: string
) {
  // Optimistic concurrency: only claim if still broadcast and unassigned
  const { data: task, error } = await supabase
    .from('tasks')
    .update({
      assigned_to: userId,
      status: 'assigned',
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .eq('status', 'broadcast')      // guard: must still be broadcast
    .is('assigned_to', null)         // guard: must be unclaimed
    .select()
    .single() as { data: Task | null; error: any }

  if (error) throw new Error('Failed to claim task — it may have already been taken.')
  if (!task) throw new Error('Task was already claimed by another user.')

  // In-app notification confirming the claim
  await createNotification(
    supabase,
    userId,
    'task_assigned',
    'Task Claimed',
    `Task successfully assigned: "${task.title}". Head to the AI Studio to start working.`,
    `${SITE_URL}/dashboard/ai-studio/${task.id}`
  )

  // Audit trail
  await logAudit(supabase, userId, 'task', 'claimed', { task_id: task.id, title: task.title })

  return task
}

// Business Action: Assign Task to All (Admin only)
export async function assignTaskToAll(
  supabase: any,
  actorId: string,
  taskId: string,
  userIds: string[]
) {
  // Fetch existing task
  const { data: currentTask } = await supabase.from('tasks').select('*').eq('id', taskId).single() as { data: Task | null }
  if (!currentTask) throw new Error('Task not found')

  if (!isValidTransition(currentTask.status, 'assigned')) {
    throw new Error(`Cannot assign a task that is in state "${currentTask.status}"`)
  }

  // Assign the original task to the first user
  if (userIds.length > 0) {
    const firstUserId = userIds[0]
    await assignTask(supabase, actorId, taskId, firstUserId)
    
    // Create clones for the rest
    for (let i = 1; i < userIds.length; i++) {
      await createTask(supabase, actorId, {
        title: currentTask.title,
        description: currentTask.description || undefined,
        product_image_url: currentTask.product_image_url || undefined,
        assigned_to: userIds[i],
        deadline: currentTask.deadline || undefined,
      })
    }
  }
}

// Business Action: Assign Task (Admin only)
export async function assignTask(
  supabase: any,
  actorId: string,
  taskId: string,
  userId: string
) {
  // Fetch existing task
  const { data: currentTask } = await supabase.from('tasks').select('*').eq('id', taskId).single() as { data: Task | null }
  if (!currentTask) throw new Error('Task not found')

  if (!isValidTransition(currentTask.status, 'assigned')) {
    throw new Error(`Cannot assign a task that is in state "${currentTask.status}"`)
  }

  const { data: task, error } = await supabase
    .from('tasks')
    .update({
      assigned_to: userId,
      status: 'assigned',
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .select()
    .single() as { data: Task | null; error: any }

  if (error) throw new Error(error.message)
  if (!task) throw new Error('Task update failed')

  const assignedUser = await getProfile(supabase, userId)
  if (assignedUser) {
    const actionUrl = `${SITE_URL}/dashboard/tasks/${task.id}`
    
    // In-app Notification
    const notificationId = await createNotification(
      supabase,
      userId,
      'task_assigned',
      'New Task Assigned',
      `You have been assigned the task: "${task.title}"`,
      actionUrl
    )

    // Email Notification
    if (notificationId) {
      await triggerTaskAssignedEmail(
        notificationId,
        { id: task.id, title: task.title, description: task.description, deadline: task.deadline },
        { email: assignedUser.email, full_name: assignedUser.full_name }
      )
    }

    // Log audit
    await logAudit(supabase, actorId, 'task', 'assigned', {
      task_id: task.id,
      assignee_id: userId,
      assignee_email: assignedUser.email,
    })
  }

  return task
}


// Business Action: Submit Task (User only)
export async function submitTask(
  supabase: any,
  actorId: string,
  taskId: string,
  notes: string | null
) {
  const { data: currentTask } = await supabase.from('tasks').select('*').eq('id', taskId).single() as { data: Task | null }
  if (!currentTask) throw new Error('Task not found')

  if (currentTask.assigned_to !== actorId) {
    throw new Error('You are not authorized to submit this task')
  }

  if (!isValidTransition(currentTask.status, 'submitted')) {
    throw new Error(`Cannot submit a task from state "${currentTask.status}"`)
  }

  // 1. Fetch generated images
  const { data: images, error: imagesError } = await supabase
    .from('generated_images')
    .select('*')
    .eq('task_id', taskId) as { data: GeneratedImage[] | null; error: any }

  if (imagesError) throw new Error('Could not fetch task images for validation')
  const outputs = images || []

  // 2. Validate outputs constraints:
  // - Minimum 8 total outputs
  // - No failed jobs
  // - White Background count: >= 1
  // - Theme-Based Backgrounds count: >= 2
  // - Creative Backgrounds count: >= 2
  // - Model Wearing Images count: >= 3
  
  const whiteCount = outputs.filter(img => img.type === 'white_background' && img.status === 'completed').length
  const themeCount = outputs.filter(img => img.type === 'theme_background' && img.status === 'completed').length
  const creativeCount = outputs.filter(img => img.type === 'creative_background' && img.status === 'completed').length
  const modelCount = outputs.filter(img => img.type === 'model_wearing' && img.status === 'completed').length
  const failedJobsCount = outputs.filter(img => img.status === 'failed').length
  const totalCompleted = whiteCount + themeCount + creativeCount + modelCount

  if (failedJobsCount > 0) {
    throw new Error(`Cannot submit: There are ${failedJobsCount} failed generation jobs in the gallery. Please delete them first.`)
  }

  if (totalCompleted < 8) {
    throw new Error(`Cannot submit: You have completed ${totalCompleted}/8 required outputs. Ensure all variations are completed.`)
  }

  if (whiteCount < 1) {
    throw new Error(`Cannot submit: Missing required White Background output (Have ${whiteCount}/1).`)
  }
  if (themeCount < 2) {
    throw new Error(`Cannot submit: Missing required Theme Background outputs (Have ${themeCount}/2).`)
  }
  if (creativeCount < 2) {
    throw new Error(`Cannot submit: Missing required Creative Background outputs (Have ${creativeCount}/2).`)
  }
  if (modelCount < 3) {
    throw new Error(`Cannot submit: Missing required Model Wearing outputs (Have ${modelCount}/3).`)
  }

  // Transition status
  const { data: task, error } = await supabase
    .from('tasks')
    .update({
      status: 'submitted',
      submission_notes: notes,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .select()
    .single() as { data: Task | null; error: any }

  if (error) throw new Error(error.message)
  if (!task) throw new Error('Task submission failed')

  // Notify task creator (Admin)
  if (task.created_by) {
    const actionUrl = `${SITE_URL}/dashboard/tasks/${task.id}`
    const userProfile = await getProfile(supabase, actorId)
    const creatorProfile = await getProfile(supabase, task.created_by)
    
    const assigneeName = userProfile?.full_name || userProfile?.email || 'User'

    // In-app Notification
    const notificationId = await createNotification(
      supabase,
      task.created_by,
      'task_submitted',
      'Task Submitted',
      `Task "${task.title}" has been submitted by ${assigneeName} for review.`,
      actionUrl
    )

    // Email Notification
    if (creatorProfile && notificationId) {
      await triggerTaskSubmittedEmail(
        notificationId,
        { id: task.id, title: task.title },
        assigneeName,
        notes
      )
    }
  }

  // Log audit
  await logAudit(supabase, actorId, 'task', 'submitted', { task_id: task.id })

  return task
}

// Business Action: Accept Task (Admin only)
export async function acceptTask(
  supabase: any,
  actorId: string,
  taskId: string
) {
  const { data: currentTask } = await supabase.from('tasks').select('*').eq('id', taskId).single() as { data: Task | null }
  if (!currentTask) throw new Error('Task not found')

  if (!isValidTransition(currentTask.status, 'accepted')) {
    throw new Error(`Cannot accept a task from state "${currentTask.status}"`)
  }

  const { data: task, error } = await supabase
    .from('tasks')
    .update({
      status: 'accepted',
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .select()
    .single() as { data: Task | null; error: any }

  if (error) throw new Error(error.message)
  if (!task) throw new Error('Task update failed')

  // Notify assignee (User)
  if (task.assigned_to) {
    const actionUrl = `${SITE_URL}/dashboard/tasks/${task.id}`
    const adminProfile = await getProfile(supabase, actorId)
    const userProfile = await getProfile(supabase, task.assigned_to)
    
    const adminName = adminProfile?.full_name || adminProfile?.email || 'Admin'

    // In-app Notification
    const notificationId = await createNotification(
      supabase,
      task.assigned_to,
      'task_accepted',
      'Task Approved',
      `Your submission for "${task.title}" has been approved. Great job!`,
      actionUrl
    )

    // Email Notification
    if (userProfile && notificationId) {
      await triggerTaskApprovedEmail(
        notificationId,
        { id: task.id, title: task.title },
        { email: userProfile.email, full_name: userProfile.full_name },
        adminName
      )
    }
  }

  // Log audit
  await logAudit(supabase, actorId, 'task', 'accepted', { task_id: task.id })

  return task
}

// Business Action: Request Revision (Admin only)
export async function requestRevision(
  supabase: any,
  actorId: string,
  taskId: string,
  notes: string
) {
  if (!notes || notes.trim() === '') {
    throw new Error('Revision notes are required to request a revision')
  }

  const { data: currentTask } = await supabase.from('tasks').select('*').eq('id', taskId).single() as { data: Task | null }
  if (!currentTask) throw new Error('Task not found')

  if (!isValidTransition(currentTask.status, 'revision_requested')) {
    throw new Error(`Cannot request revision on a task in state "${currentTask.status}"`)
  }

  const { data: task, error } = await supabase
    .from('tasks')
    .update({
      status: 'revision_requested',
      submission_notes: notes, // Store feedback in submission notes
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .select()
    .single() as { data: Task | null; error: any }

  if (error) throw new Error(error.message)
  if (!task) throw new Error('Task update failed')

  // Notify assignee (User)
  if (task.assigned_to) {
    const actionUrl = `${SITE_URL}/dashboard/tasks/${task.id}`
    const userProfile = await getProfile(supabase, task.assigned_to)

    // In-app Notification
    const notificationId = await createNotification(
      supabase,
      task.assigned_to,
      'task_revision',
      'Revision Requested',
      `A revision has been requested for: "${task.title}". Feedback: "${notes}"`,
      actionUrl
    )

    // Email Notification
    if (userProfile && notificationId) {
      await triggerRevisionRequestedEmail(
        notificationId,
        { id: task.id, title: task.title },
        { email: userProfile.email, full_name: userProfile.full_name },
        notes
      )
    }
  }

  // Log audit
  await logAudit(supabase, actorId, 'task', 'revision_requested', { task_id: task.id, feedback: notes })

  return task
}

// Business Action: Delete Task (Admin only)
export async function deleteTask(
  supabase: any,
  actorId: string,
  taskId: string
) {
  const { data: task } = await supabase.from('tasks').select('title').eq('id', taskId).single()
  
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)

  if (error) throw new Error(error.message)

  // Log audit
  await logAudit(supabase, actorId, 'task', 'deleted', { task_id: taskId, title: task?.title })

  return true
}
