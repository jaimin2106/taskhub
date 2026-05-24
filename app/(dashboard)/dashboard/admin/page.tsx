import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/supabase'
import { DashboardHeader } from '@/components/dashboard/header'
import { Button } from '@/components/ui/button'
import {
  Users,
  CircleCheck,
  Clock,
  ArrowRight,
  ImageIcon,
  Plus,
  SquarePlay,
  ChartColumnBig,
  SquareCheck,
  Inbox,
  Eye,
  Sparkles,
} from 'lucide-react'

export const metadata = {
  title: 'Admin Dashboard — TaskHub',
  description: 'Manage users, task assignments, approvals, and system metrics.',
}

interface TaskWithRelations {
  id: string
  title: string
  status: any
  product_image_url: string | null
  created_at: string
  updated_at?: string
  profiles: { id: string; full_name: string | null; email: string } | null
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function getStatusConfig(status: string) {
  const map: Record<string, { label: string; dot: string; bg: string; text: string }> = {
    pending:             { label: 'Pending',    dot: 'bg-zinc-400',   bg: 'bg-zinc-500/10 border-zinc-500/20',   text: 'text-zinc-400' },
    assigned:            { label: 'Assigned',   dot: 'bg-violet-400', bg: 'bg-violet-500/10 border-violet-500/20', text: 'text-violet-400' },
    broadcast:           { label: 'Broadcast',  dot: 'bg-blue-400',   bg: 'bg-blue-500/10 border-blue-500/20',   text: 'text-blue-400' },
    in_progress:         { label: 'In Progress', dot: 'bg-cyan-400',  bg: 'bg-cyan-500/10 border-cyan-500/20',   text: 'text-cyan-400' },
    submitted:           { label: 'Submitted',  dot: 'bg-amber-400',  bg: 'bg-amber-500/10 border-amber-500/20', text: 'text-amber-400' },
    accepted:            { label: 'Accepted',   dot: 'bg-green-400',  bg: 'bg-green-500/10 border-green-500/20', text: 'text-green-400' },
    revision_requested:  { label: 'Revision',   dot: 'bg-red-400',    bg: 'bg-red-500/10 border-red-500/20',     text: 'text-red-400' },
  }
  return map[status] ?? { label: status, dot: 'bg-zinc-400', bg: 'bg-zinc-500/10 border-zinc-500/20', text: 'text-zinc-400' }
}

export default async function AdminDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single() as { data: Profile | null; error: unknown }

  if (profile?.role !== 'admin') redirect('/dashboard')

  // Parallelize all data fetching
  const [
    { count: usersCount },
    { count: activeTasksCount },
    { count: pendingReviewsCount },
    { count: completedTasksCount },
    { data: reviewQueue },
    { data: taskQueue }
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'user'),
    supabase.from('tasks').select('*', { count: 'exact', head: true }).in('status', ['assigned', 'in_progress', 'revision_requested']),
    supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('status', 'submitted'),
    supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('status', 'accepted'),
    supabase.from('tasks').select('*, profiles:assigned_to(id, full_name, email)').eq('status', 'submitted').order('updated_at', { ascending: false }).limit(5),
    supabase.from('tasks').select('*, profiles:assigned_to(id, full_name, email)').in('status', ['pending', 'assigned', 'in_progress', 'revision_requested']).order('created_at', { ascending: false }).limit(5)
  ]) as [
    { count: number | null },
    { count: number | null },
    { count: number | null },
    { count: number | null },
    { data: TaskWithRelations[] | null },
    { data: TaskWithRelations[] | null }
  ]

  const stats = [
    {
      label: 'Needs Review',
      value: pendingReviewsCount || 0,
      icon: Clock,
      accentColor: 'bg-amber-500',
      iconColor: 'text-amber-400',
      iconBg: 'bg-amber-500/10',
      urgent: (pendingReviewsCount || 0) > 0,
    },
    {
      label: 'In Progress',
      value: activeTasksCount || 0,
      icon: SquarePlay,
      accentColor: 'bg-cyan-500',
      iconColor: 'text-cyan-400',
      iconBg: 'bg-cyan-500/10',
      urgent: false,
    },
    {
      label: 'Completed',
      value: completedTasksCount || 0,
      icon: SquareCheck,
      accentColor: 'bg-green-500',
      iconColor: 'text-green-400',
      iconBg: 'bg-green-500/10',
      urgent: false,
    },
    {
      label: 'Team Members',
      value: usersCount || 0,
      icon: Users,
      accentColor: 'bg-violet-500',
      iconColor: 'text-violet-400',
      iconBg: 'bg-violet-500/10',
      urgent: false,
    },
  ]

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col selection:bg-violet-600/30 selection:text-white">
      <DashboardHeader />

      <main className="flex-1 px-4 sm:px-6 py-6 sm:py-8 max-w-6xl mx-auto w-full space-y-6 sm:space-y-8 animate-in fade-in duration-300">

        {/* ── HEADER ── */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-zinc-50 tracking-tight">
              Command Center
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 leading-relaxed">
              Review submissions, monitor active tasks, and manage your creative team.
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/dashboard/admin/analytics">
              <Button variant="ghost" size="sm" className="text-zinc-500 hover:text-zinc-200 hover:bg-white/5 text-xs h-9 px-3 rounded-xl">
                <ChartColumnBig className="w-3.5 h-3.5 mr-1.5" />
                Analytics
              </Button>
            </Link>
            <Link href="/dashboard/admin/users">
              <Button variant="ghost" size="sm" className="text-zinc-500 hover:text-zinc-200 hover:bg-white/5 text-xs h-9 px-3 rounded-xl">
                <Users className="w-3.5 h-3.5 mr-1.5" />
                Team
              </Button>
            </Link>
            <Link href="/dashboard/tasks">
              <Button size="sm" className="bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold h-9 px-4 rounded-xl shadow-[0_2px_12px_rgba(124,58,237,0.25)] transition-all hover:shadow-[0_4px_20px_rgba(124,58,237,0.35)]">
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Create Task
              </Button>
            </Link>
          </div>
        </div>

        {/* ── STATS GRID ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="relative group rounded-2xl border border-white/[0.06] bg-zinc-900/30 overflow-hidden transition-colors hover:border-white/[0.1]"
            >
              {/* Left accent bar */}
              <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${stat.accentColor} rounded-l-2xl`} />

              <div className="p-4 sm:p-5 pl-5 sm:pl-6">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[10px] sm:text-[11px] font-semibold text-zinc-500 uppercase tracking-wider leading-none">{stat.label}</p>
                  <div className={`w-7 h-7 rounded-lg ${stat.iconBg} flex items-center justify-center`}>
                    <stat.icon className={`w-3.5 h-3.5 ${stat.iconColor}`} />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl sm:text-3xl font-bold text-zinc-50 tabular-nums leading-none">{stat.value}</p>
                  {stat.urgent && stat.value > 0 && (
                    <span className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/15 rounded-full px-2 py-0.5 uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Action
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── QUEUES ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">

          {/* ── REVIEW QUEUE ── */}
          <div className="border border-white/[0.06] rounded-2xl bg-zinc-900/20 overflow-hidden">
            {/* Section header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.04]">
              <div className="flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">Review Queue</h3>
                {(pendingReviewsCount || 0) > 0 && (
                  <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/15 rounded-full px-2 py-0.5">
                    {pendingReviewsCount}
                  </span>
                )}
              </div>
            </div>

            {/* Content */}
            {(!reviewQueue || reviewQueue.length === 0) ? (
              <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                <div className="w-11 h-11 rounded-2xl bg-zinc-800/50 border border-white/[0.06] flex items-center justify-center mb-3">
                  <CircleCheck className="h-5 w-5 text-green-500/60" />
                </div>
                <p className="text-sm font-semibold text-zinc-300">All caught up</p>
                <p className="text-xs text-zinc-600 mt-1 max-w-[220px]">
                  No submissions waiting for your review right now.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.04]">
                {reviewQueue.map((task) => (
                  <Link
                    href={`/dashboard/ai-studio/${task.id}`}
                    key={task.id}
                    className="group flex items-center gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors"
                  >
                    {/* Thumbnail */}
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/10 bg-zinc-950 flex-shrink-0 flex items-center justify-center">
                      {task.product_image_url ? (
                        <img src={task.product_image_url} alt={task.title} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-zinc-700" />
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-[13px] font-semibold text-zinc-200 truncate group-hover:text-white transition-colors">
                        {task.title}
                      </h4>
                      <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {task.profiles?.full_name || task.profiles?.email || 'Unassigned'}
                        {task.updated_at && (
                          <span className="text-zinc-600"> · {timeAgo(task.updated_at)}</span>
                        )}
                      </p>
                    </div>

                    {/* Action hint */}
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/15 rounded-lg px-2.5 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Eye className="w-3 h-3" />
                        Review
                      </span>
                      <ArrowRight className="w-4 h-4 text-zinc-700 group-hover:text-zinc-400 transition-colors sm:hidden" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* ── TASK QUEUE ── */}
          <div className="border border-white/[0.06] rounded-2xl bg-zinc-900/20 overflow-hidden">
            {/* Section header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.04]">
              <div className="flex items-center gap-2.5">
                <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">Active Tasks</h3>
                {(activeTasksCount || 0) > 0 && (
                  <span className="text-[10px] font-semibold text-zinc-400 bg-zinc-800 border border-white/[0.06] rounded-full px-2 py-0.5">
                    {activeTasksCount}
                  </span>
                )}
              </div>
              <Link href="/dashboard/tasks" className="text-[11px] text-violet-400 font-semibold hover:text-violet-300 transition-colors">
                View all
              </Link>
            </div>

            {/* Content */}
            {(!taskQueue || taskQueue.length === 0) ? (
              <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                <div className="w-11 h-11 rounded-2xl bg-zinc-800/50 border border-white/[0.06] flex items-center justify-center mb-3">
                  <Inbox className="h-5 w-5 text-zinc-600" />
                </div>
                <p className="text-sm font-semibold text-zinc-300">No active tasks</p>
                <p className="text-xs text-zinc-600 mt-1 max-w-[220px]">
                  Create a new task to start assigning work to your team.
                </p>
                <Link href="/dashboard/tasks" className="mt-4">
                  <Button size="sm" variant="outline" className="text-xs h-8 px-3 rounded-xl border-white/10 text-zinc-400 hover:text-white hover:border-white/20">
                    <Plus className="w-3 h-3 mr-1.5" />
                    New Task
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.04]">
                {taskQueue.map((task) => {
                  const status = getStatusConfig(task.status)
                  return (
                    <Link
                      href={`/dashboard/ai-studio/${task.id}`}
                      key={task.id}
                      className="group flex items-center gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors"
                    >
                      {/* Thumbnail */}
                      <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/10 bg-zinc-950 flex-shrink-0 flex items-center justify-center">
                        {task.product_image_url ? (
                          <img src={task.product_image_url} alt={task.title} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="h-4 w-4 text-zinc-700" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[13px] font-semibold text-zinc-200 truncate group-hover:text-white transition-colors">
                          {task.title}
                        </h4>
                        <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                          {task.profiles?.full_name || task.profiles?.email || 'Unassigned'}
                          <span className="text-zinc-600"> · {timeAgo(task.created_at)}</span>
                        </p>
                      </div>

                      {/* Status badge */}
                      <div className="shrink-0">
                        <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${status.text} ${status.bg} border rounded-lg px-2.5 py-1`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                          {status.label}
                        </span>
                      </div>

                      <ArrowRight className="w-4 h-4 text-zinc-700 group-hover:text-zinc-400 transition-colors shrink-0 hidden sm:block" />
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  )
}
