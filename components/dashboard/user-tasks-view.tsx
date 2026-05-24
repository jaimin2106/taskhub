'use client'

import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowRight, ImageIcon, Calendar, PlaySquare, CheckSquare, Sparkles } from 'lucide-react'
import { useUserTasks, useBroadcastTasks } from '@/lib/hooks/use-tasks'
import { claimTaskAction } from '@/lib/claim-task-action'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'


interface TaskWithImages {
  id: string
  title: string
  status: any
  product_image_url: string | null
  deadline: string | null
  created_at: string
  generated_images?: Array<{ id: string; status: string }>
}

export function UserTasksView({ userId, initialTasks }: { userId: string, initialTasks: any[] }) {
  const { data: userTasks = initialTasks } = useUserTasks(userId)
  const { data: broadcastTasks = [] } = useBroadcastTasks()
  const queryClient = useQueryClient()


  const activeTasks = userTasks.filter(t => ['assigned', 'in_progress', 'revision_requested'].includes(t.status))
  const recentActivity = userTasks.filter(t => ['submitted', 'accepted'].includes(t.status)).slice(0, 5)

  const activeCount = activeTasks.length
  const submittedCount = userTasks.filter(t => t.status === 'submitted').length
  const acceptedCount = userTasks.filter(t => t.status === 'accepted').length

  const handleClaim = async (taskId: string) => {
    try {
      await claimTaskAction(userId, taskId)
      toast.success('Task claimed! Head to the AI Studio to start working.')
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    } catch (err: any) {
      toast.error(err.message || 'Failed to claim task. Someone else may have claimed it.')
      queryClient.invalidateQueries({ queryKey: ['tasks', 'broadcast'] })
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'assigned':
        return <Badge variant="outline" className="border-violet-500/20 bg-violet-500/10 text-violet-400 text-[10px] capitalize">assigned</Badge>
      case 'in_progress':
        return <Badge variant="outline" className="border-cyan-500/20 bg-cyan-500/10 text-cyan-400 text-[10px] capitalize">in progress</Badge>
      case 'submitted':
        return <Badge variant="outline" className="border-amber-500/20 bg-amber-500/10 text-amber-400 text-[10px] capitalize">submitted</Badge>
      case 'accepted':
        return <Badge variant="outline" className="border-green-500/20 bg-green-500/10 text-green-400 text-[10px] capitalize">accepted</Badge>
      case 'revision_requested':
        return <Badge variant="outline" className="border-red-500/20 bg-red-500/10 text-red-400 text-[10px] capitalize">revision</Badge>
      case 'broadcast':
        return <Badge variant="outline" className="border-blue-500/20 bg-blue-500/10 text-blue-400 text-[10px] capitalize">Available</Badge>
      default:
        return <Badge variant="outline" className="text-[10px] capitalize">{status}</Badge>
    }
  }

  const renderTaskList = (tasks: TaskWithImages[] | null, emptyMessage: string, isBroadcast = false) => {
    if (!tasks || tasks.length === 0) {
      return (
        <div className="text-center py-8 border border-white/[0.06] rounded-2xl bg-zinc-900/20">
          <p className="text-xs text-zinc-500">{emptyMessage}</p>
        </div>
      )
    }

    return (
      <div className="border border-white/[0.06] rounded-2xl bg-zinc-900/20 overflow-hidden divide-y divide-white/[0.04]">
        {tasks.map((task) => {
          const completedCount = task.generated_images?.filter((img) => img.status === 'completed').length || 0
          const progressPct = Math.round((completedCount / 8) * 100)

          return (
            <div key={task.id} className="group flex items-center justify-between p-4 transition-all hover:bg-white/[0.02]">
              <Link href={isBroadcast ? '#' : `/dashboard/ai-studio/${task.id}`} className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-lg overflow-hidden border border-white/10 bg-zinc-950 flex-shrink-0 flex items-center justify-center">
                  {task.product_image_url ? (
                    <img src={task.product_image_url} alt={task.title} className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="h-4 w-4 text-zinc-600" />
                  )}
                </div>
                <div className="min-w-0">
                  <h4 className="font-semibold text-zinc-100 group-hover:text-violet-400 transition-colors text-xs truncate">
                    {task.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-1">
                    {getStatusBadge(task.status)}
                    {task.deadline && (
                      <span className="text-[10px] text-zinc-500 flex items-center gap-0.5">
                        <Calendar className="h-3 w-3" />
                        {new Date(task.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </span>
                    )}
                  </div>
                </div>
              </Link>

              <div className="flex items-center gap-6 ml-4">
                {isBroadcast ? (
                  <Button
                    onClick={() => handleClaim(task.id)}
                    className="bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs h-8 px-4 font-semibold"
                  >
                    Claim Task
                  </Button>
                ) : (
                  <>
                    {(task.status === 'assigned' || task.status === 'in_progress' || task.status === 'revision_requested') && (
                      <div className="hidden sm:block space-y-1 w-24">
                        <div className="flex justify-between text-[9px] font-bold text-zinc-500">
                          <span>Progress</span>
                          <span>{Math.min(completedCount, 8)}/8</span>
                        </div>
                        <div className="h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
                          <div className="h-full bg-violet-600 rounded-full transition-all" style={{ width: `${Math.min(progressPct, 100)}%` }} />
                        </div>
                      </div>
                    )}
                    <Link href={`/dashboard/ai-studio/${task.id}`}>
                      <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <>
      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-white/[0.06] bg-zinc-900/20 p-5 flex flex-col gap-2">
          <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Active Tasks</p>
          <p className="text-2xl font-bold text-zinc-50">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-white/[0.06] bg-zinc-900/20 p-5 flex flex-col gap-2">
          <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Submitted</p>
          <p className="text-2xl font-bold text-zinc-50">{submittedCount}</p>
        </div>
        <div className="rounded-2xl border border-white/[0.06] bg-zinc-900/20 p-5 flex flex-col gap-2">
          <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Accepted</p>
          <p className="text-2xl font-bold text-zinc-50">{acceptedCount}</p>
        </div>
      </div>

      <div className="space-y-8">
        {/* Broadcast Tasks Section */}
        {broadcastTasks.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-blue-400" />
              Available to Claim
            </h3>
            {renderTaskList(broadcastTasks, "No tasks available to claim.", true)}
          </div>
        )}

        {/* Active Tasks Section */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
            <PlaySquare className="h-4 w-4 text-violet-400" />
            Continue Working (Assigned & Revisions)
          </h3>
          {renderTaskList(activeTasks, "You have no active tasks. Take a break!")}
        </div>

        {/* Recent Activity Section */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
            <CheckSquare className="h-4 w-4 text-green-400" />
            Recent Submissions
          </h3>
          {renderTaskList(recentActivity, "No recent submissions.")}
        </div>
      </div>
    </>
  )
}

