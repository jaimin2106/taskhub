import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/supabase'
import { DashboardHeader } from '@/components/dashboard/header'
import { TaskDetailView } from '@/components/tasks/task-detail-view'
import { AlertCircle } from 'lucide-react'

interface TaskWithRelations {
  id: string
  title: string
  description: string | null
  status: any
  assigned_to: string | null
  created_by: string | null
  product_image_url: string | null
  deadline: string | null
  submission_notes: string | null
  created_at: string
  updated_at: string
  profiles: { id: string; full_name: string | null; email: string; avatar_url: string | null } | null
}

export const metadata = {
  title: 'AI Stage Studio — TaskHub',
  description: 'Generate product photorealistic scenes, refine compositions, and manage workflows.',
}

export default async function TaskDetailPage({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params
  
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Get user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single() as { data: Profile | null; error: unknown }

  if (!profile) {
    redirect('/login')
  }

  // Fetch Task Details
  const { data: task, error: taskError } = await supabase
    .from('tasks')
    .select('*, profiles:assigned_to(id, full_name, email, avatar_url)')
    .eq('id', taskId)
    .single() as { data: TaskWithRelations | null; error: any }

  if (taskError || !task) {
    console.error('Task fetch error:', taskError)
    redirect('/dashboard/tasks')
  }

  // Security Gate: Regular users can only view tasks assigned to them!
  const isAdmin = profile.role === 'admin'
  const isAssignee = task.assigned_to === user.id
  
  if (!isAdmin && !isAssignee) {
    redirect('/dashboard/tasks')
  }

  // Fetch Generated Images for task
  const { data: generatedImages, error: imagesError } = await supabase
    .from('generated_images')
    .select('*')
    .eq('task_id', taskId)
    .order('created_at', { ascending: false })

  if (imagesError) {
    console.error('Error fetching generated images:', imagesError)
  }

  // Fetch Profiles (to allow user reassignment if needed)
  const { data: users } = await supabase
    .from('profiles')
    .select('*')
    .order('full_name', { ascending: true }) as { data: Profile[] | null }

  // Fetch Audit Logs
  const { data: auditLogs } = await supabase
    .from('audit_logs')
    .select('*')
    .eq('entity', 'task')
    .order('created_at', { ascending: false })

  // Filter logs locally where metadata has this task id
  const taskLogs = (auditLogs || []).filter((log: any) => log.metadata?.task_id === taskId)

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col selection:bg-violet-600/30 selection:text-white">
      {/* Shared Dashboard Header */}
      <DashboardHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10">
        <TaskDetailView
          task={task}
          actorProfile={profile}
          users={users || []}
          initialImages={generatedImages || []}
          initialActivity={taskLogs}
        />
      </main>
    </div>
  )
}

