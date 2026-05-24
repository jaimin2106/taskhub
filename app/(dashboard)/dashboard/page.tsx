import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/supabase'
import { DashboardHeader } from '@/components/dashboard/header'
import { UserTasksView } from '@/components/dashboard/user-tasks-view'

export const metadata = {
  title: 'Workspace Dashboard — TaskHub',
  description: 'AI product photography studio dashboard.',
}

interface TaskWithImages {
  id: string
  title: string
  status: any
  product_image_url: string | null
  deadline: string | null
  created_at: string
  generated_images: Array<{ id: string; status: string }>
}

export default async function UserDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single() as { data: Profile | null; error: unknown }

  if (profile?.role === 'admin') redirect('/dashboard/admin')

  // Fetch initial tasks to pass down for SSR hydration
  const { data: initialTasks } = await supabase
    .from('tasks')
    .select('*, generated_images(id, status)')
    .eq('assigned_to', user.id)
    .order('updated_at', { ascending: false })

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col selection:bg-violet-600/30 selection:text-white">
      <DashboardHeader />

      <main className="flex-1 px-6 py-8 max-w-4xl mx-auto w-full space-y-8 animate-in fade-in duration-300">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-zinc-50 tracking-tight">Studio Dashboard</h1>
        </div>

        <UserTasksView userId={user.id} initialTasks={initialTasks || []} />
      </main>
    </div>
  )
}
