import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { DashboardHeader } from '@/components/dashboard/header'
import { Button } from '@/components/ui/button'
import { Users, Search, ArrowLeft } from 'lucide-react'
import type { Profile } from '@/types/supabase'
import { UsersTable } from '@/components/admin/users-table'

export const metadata = {
  title: 'User Management — Admin',
  description: 'Manage users, view statistics, and monitor performance.',
}

export default async function AdminUsersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single() as { data: Profile | null; error: unknown }

  if (currentProfile?.role !== 'admin') redirect('/dashboard')

  // Fetch all users except the current admin, with their task counts
  const { data: profiles } = await supabase
    .from('profiles')
    .select(`
      *,
      assigned_tasks:tasks!tasks_assigned_to_fkey(id, status),
      submitted_tasks:tasks!tasks_assigned_to_fkey(id)
    `)
    .order('created_at', { ascending: false })

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col selection:bg-violet-600/30 selection:text-white">
      <DashboardHeader />

      <main className="flex-1 px-6 py-10 max-w-7xl mx-auto w-full space-y-10 animate-in fade-in duration-300">
        <div className="space-y-4 border-b border-white/[0.04] pb-6">
          <Link href="/dashboard/admin" className="text-xs font-semibold text-zinc-500 hover:text-zinc-300 flex items-center gap-1.5 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Overview
          </Link>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h1 className="text-3xl font-extrabold text-zinc-50 tracking-tight leading-none">
                User Management
              </h1>
              <p className="text-xs text-zinc-400">
                Monitor user statistics, assignments, and overall performance.
              </p>
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex items-center gap-4 bg-zinc-900/20 border border-white/[0.06] p-3 rounded-2xl backdrop-blur-md">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input 
              type="text" 
              placeholder="Search users by name or email..." 
              className="w-full bg-zinc-950/50 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20 transition-all"
            />
          </div>
          <div className="flex-1" />
          <Button className="bg-white text-zinc-950 hover:bg-zinc-200 rounded-xl text-xs font-bold px-4 py-2 h-auto shadow-[0_0_15px_rgba(255,255,255,0.1)]">
            Export CSV
          </Button>
        </div>

        {/* Users Table */}
        <div className="bg-zinc-900/20 border border-white/[0.06] rounded-3xl overflow-hidden backdrop-blur-md">
          <UsersTable profiles={profiles || []} currentUserId={user.id} />
        </div>
      </main>
    </div>
  )
}
