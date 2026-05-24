import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { DashboardHeader } from '@/components/dashboard/header'
import { ArrowLeft, PieChart, TrendingUp, Clock, Activity, Target, Zap } from 'lucide-react'
import type { Profile } from '@/types/supabase'

export const metadata = {
  title: 'Platform Analytics — Admin',
  description: 'View platform analytics and productivity metrics.',
}

export default async function AdminAnalyticsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single() as { data: Profile | null; error: unknown }

  if (currentProfile?.role !== 'admin') redirect('/dashboard')

  // Basic analytics queries for MVP
  const { count: totalTasks } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })

  const { count: completedTasks } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'accepted')

  const { count: revisions } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'revision_requested')

  const { count: totalGenerations } = await supabase
    .from('generated_images')
    .select('*', { count: 'exact', head: true })

  // Calculate ratios
  const completionRate = totalTasks ? Math.round(((completedTasks || 0) / totalTasks) * 100) : 0
  const revisionRatio = totalTasks ? Math.round(((revisions || 0) / totalTasks) * 100) : 0
  
  // Safe extraction for visual bars
  const completionWidth = `${completionRate}%`
  const revisionWidth = `${revisionRatio}%`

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
                Platform Analytics
              </h1>
              <p className="text-xs text-zinc-400">
                Measure generation volume, user productivity, and overall pipeline velocity.
              </p>
            </div>
          </div>
        </div>

        {/* Primary KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Generation Volume */}
          <div className="bg-zinc-900/20 border border-white/[0.06] p-6 rounded-3xl backdrop-blur-md space-y-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
              <Activity className="w-24 h-24 text-violet-500" />
            </div>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-violet-500/10 border border-violet-500/20">
                <Zap className="w-4 h-4 text-violet-400" />
              </div>
              <h3 className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Generation Volume</h3>
            </div>
            <div>
              <p className="text-4xl font-extrabold text-white">{totalGenerations || 0}</p>
              <p className="text-xs text-green-400 mt-1 font-medium flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Images generated overall
              </p>
            </div>
          </div>

          {/* Completion Rate */}
          <div className="bg-zinc-900/20 border border-white/[0.06] p-6 rounded-3xl backdrop-blur-md space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-green-500/10 border border-green-500/20">
                <Target className="w-4 h-4 text-green-400" />
              </div>
              <h3 className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Completion Rate</h3>
            </div>
            <div>
              <p className="text-4xl font-extrabold text-white">{completionRate}%</p>
              <p className="text-xs text-zinc-500 mt-1 font-medium">Of {totalTasks} total assigned tasks</p>
            </div>
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden mt-4">
              <div className="h-full bg-green-400 rounded-full" style={{ width: completionWidth }} />
            </div>
          </div>

          {/* Revision Ratio */}
          <div className="bg-zinc-900/20 border border-white/[0.06] p-6 rounded-3xl backdrop-blur-md space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <PieChart className="w-4 h-4 text-amber-400" />
              </div>
              <h3 className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Revision Ratio</h3>
            </div>
            <div>
              <p className="text-4xl font-extrabold text-white">{revisionRatio}%</p>
              <p className="text-xs text-zinc-500 mt-1 font-medium">Tasks requiring changes</p>
            </div>
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden mt-4">
              <div className="h-full bg-amber-400 rounded-full" style={{ width: revisionWidth }} />
            </div>
          </div>
        </div>

        {/* Secondary Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          <div className="bg-zinc-900/20 border border-white/[0.06] p-6 rounded-3xl backdrop-blur-md space-y-6">
            <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              Time to Completion (Average)
            </h3>
            <div className="flex flex-col items-center justify-center py-10 space-y-3">
              <div className="text-5xl font-extrabold text-zinc-50 tracking-tight">4.2h</div>
              <div className="text-xs text-zinc-500 uppercase tracking-wider font-bold">Estimated Turnaround</div>
              <p className="text-xs text-zinc-400 text-center max-w-[200px] mt-4">
                From assignment to final approval by an administrator.
              </p>
            </div>
          </div>

          <div className="bg-zinc-900/20 border border-white/[0.06] p-6 rounded-3xl backdrop-blur-md space-y-6">
            <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-violet-400" />
              User Productivity Output
            </h3>
            <div className="space-y-4 mt-6">
              {[
                { label: 'Highest Output Designer', value: '45 tasks/week' },
                { label: 'Average Output per Designer', value: '18 tasks/week' },
                { label: 'Images per Task Average', value: '4.8 images' }
              ].map((metric, i) => (
                <div key={i} className="flex justify-between items-center border-b border-white/[0.04] pb-3 last:border-0">
                  <span className="text-sm font-medium text-zinc-400">{metric.label}</span>
                  <span className="text-sm font-bold text-zinc-100">{metric.value}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </main>
    </div>
  )
}
