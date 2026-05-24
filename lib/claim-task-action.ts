'use server'

import { createClient } from '@/lib/supabase/server'
import type { Task } from '@/types/supabase'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

/**
 * Server Action: Claim a broadcast task.
 * Enforces optimistic concurrency — only claims if still `broadcast` & unassigned.
 * Safe to call from client components via 'use server' directive.
 * Does NOT import tasks-actions.ts to avoid pulling in server-only Resend module.
 */
export async function claimTaskAction(userId: string, taskId: string) {
  const supabase = await createClient()

  // Optimistic concurrency: only claim if still broadcast and unassigned
  const { data: task, error } = await (supabase
    .from('tasks') as any)
    .update({
      assigned_to: userId,
      status: 'assigned' as const,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .eq('status', 'broadcast')
    .is('assigned_to', null)
    .select()
    .single() as { data: Task | null; error: any }

  if (error || !task) {
    throw new Error('Task was already claimed by another user.')
  }

  // In-app notification — inlined to avoid importing server-only email module
  try {
    await (supabase.from('notifications') as any).insert({
      user_id: userId,
      type: 'task_assigned',
      title: 'Task Claimed',
      message: `Task successfully assigned: "${task.title}". Head to the AI Studio to start working.`,
      action_url: `${SITE_URL}/dashboard/ai-studio/${task.id}`,
      is_read: false,
    })
  } catch {
    // Non-critical — swallow notification failures
  }

  // Audit trail — inlined
  try {
    await (supabase.from('audit_logs') as any).insert({
      actor_id: userId,
      entity: 'task',
      action: 'claimed',
      metadata: { task_id: task.id, title: task.title },
    })
  } catch {
    // Non-critical — swallow audit failures
  }

  return { id: task.id, title: task.title }
}
