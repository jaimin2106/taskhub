import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/supabase'
import { DashboardHeader } from '@/components/dashboard/header'
import { TasksDashboardView } from '@/components/tasks/tasks-dashboard-view'
import { Sparkles, LayoutGrid } from 'lucide-react'

export const metadata = {
  title: 'Task Management — TaskHub',
  description: 'Manage AI product photography tasks, workflows, and review deliverables.',
}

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
  generated_images: Array<{ id: string; status: string; type: string }>
  profiles: { id: string; full_name: string | null; email: string; avatar_url: string | null } | null
}

export default async function TasksPage() {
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

  const isAdmin = profile.role === 'admin'

  // Fetch initial tasks
  let tasksQuery = supabase
    .from('tasks')
    .select('*, generated_images(id, status, type), profiles:assigned_to(id, full_name, email, avatar_url)')
    .order('created_at', { ascending: false })

  if (!isAdmin) {
    // Regular users can only view their assigned tasks
    tasksQuery = tasksQuery.eq('assigned_to', user.id)
  }

  const { data: initialTasks, error: tasksError } = await tasksQuery as { data: TaskWithRelations[] | null; error: any }
  if (tasksError) {
    console.error('Error fetching initial tasks:', tasksError)
  }

  // Fetch all users for assignments (admin only or view all)
  const { data: users, error: usersError } = await supabase
    .from('profiles')
    .select('*')
    .order('full_name', { ascending: true }) as { data: Profile[] | null; error: any }

  if (usersError) {
    console.error('Error fetching profiles:', usersError)
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col selection:bg-violet-600/30 selection:text-white">
      {/* Shared Dashboard Header */}
      <DashboardHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 space-y-8">
        {/* Header section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.04] pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-violet-400 text-xs font-semibold uppercase tracking-wider">
              <LayoutGrid className="h-3.5 w-3.5" />
              Creative Operations
            </div>
            <h1 className="text-3xl font-extrabold text-zinc-50 tracking-tight leading-none">
              Task Workspaces
            </h1>
            <p className="text-xs text-zinc-400">
              {isAdmin 
                ? 'Create photography workscopes, assign designers, and review real-time AI outputs.' 
                : 'Access your assigned task workspaces and enter the AI generation studio.'}
            </p>
          </div>
        </div>

        {/* Interactive Dashboard View */}
        <TasksDashboardView
          initialTasks={initialTasks || []}
          users={users || []}
          actorProfile={profile}
        />
      </main>
    </div>
  )
}
