'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminTasks, useUserTasks, useTasksRealtime } from '@/lib/hooks/use-tasks'
import {
  Plus,
  Search,
  Filter,
  Trash2,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Eye,
  Calendar,
  Sparkles,
  Inbox,
  CircleCheck,
  TriangleAlert,
  History,
  FolderLock,
  Image as ImageIcon
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { deleteTask } from '@/lib/tasks-actions'
import type { Task, Profile } from '@/types/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
import dynamic from 'next/dynamic'

const CreateTaskModal = dynamic(() => import('./create-task-modal').then(m => m.CreateTaskModal), { ssr: false })
const AssignTaskModal = dynamic(() => import('./assign-task-modal').then(m => m.AssignTaskModal), { ssr: false })

interface TaskWithRelations extends Task {
  generated_images: Array<{ id: string; status: string; type: string }>
  profiles: { id: string; full_name: string | null; email: string; avatar_url: string | null } | null
}

interface TasksDashboardViewProps {
  initialTasks: TaskWithRelations[]
  users: Profile[]
  actorProfile: Profile
}

const ITEMS_PER_PAGE = 8

export function TasksDashboardView({ initialTasks, users, actorProfile }: TasksDashboardViewProps) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedTasks, setSelectedTasks] = useState<string[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [assignModalOpen, setAssignModalOpen] = useState(false)
  const [assignTarget, setAssignTarget] = useState<{ id: string; title: string } | null>(null)
  
  const router = useRouter()
  const supabase = createClient()
  const isAdmin = actorProfile.role === 'admin'

  // Subscribe to real-time updates globally for this view
  useTasksRealtime()

  // Use TanStack Query
  const adminQuery = useAdminTasks()
  const userQuery = useUserTasks(actorProfile.id)
  
  const queryResult = isAdmin ? adminQuery : userQuery
  const fetchedTasks = queryResult.data
  
  // Map 'assignee' to 'profiles' to maintain component compatibility, fallback to initialTasks
  const tasks = fetchedTasks 
    ? fetchedTasks.map((t: any) => ({ ...t, profiles: t.assignee })) as TaskWithRelations[]
    : initialTasks

  const refreshTasks = async () => {
    await queryResult.refetch()
  }

  // Filter tasks based on search & status
  const filteredTasks = useMemo(() => tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      (task.description && task.description.toLowerCase().includes(search.toLowerCase()))
    const matchesStatus = statusFilter === 'all' || task.status === statusFilter
    return matchesSearch && matchesStatus
  }), [tasks, search, statusFilter])

  // Pagination logic
  const totalPages = Math.ceil(filteredTasks.length / ITEMS_PER_PAGE)
  const paginatedTasks = useMemo(() => filteredTasks.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  ), [filteredTasks, currentPage])

  const handleSelectTask = (id: string) => {
    setSelectedTasks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleSelectAll = () => {
    if (selectedTasks.length === paginatedTasks.length) {
      setSelectedTasks([])
    } else {
      setSelectedTasks(paginatedTasks.map((t) => t.id))
    }
  }

  const handleDeleteTask = async (id: string) => {
    if (!confirm('Are you sure you want to delete this task? This will erase all generation assets.')) return

    try {
      await deleteTask(supabase, actorProfile.id, id)
      toast.success('Task deleted')
      refreshTasks()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete task')
    }
  }

  const handleBulkDelete = async () => {
    if (!confirm(`Are you sure you want to delete ${selectedTasks.length} tasks?`)) return
    
    try {
      // Opt UI handled by TanStack Query refetch
      for (const id of selectedTasks) {
        await deleteTask(supabase, actorProfile.id, id)
      }
      toast.success('Selected tasks deleted')
      setSelectedTasks([])
      refreshTasks()
    } catch (err: any) {
      toast.error('Failed to complete bulk delete')
      refreshTasks()
    }
  }

  const getStatusBadge = (status: Task['status']) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="border-zinc-800 bg-zinc-900/60 text-zinc-400 capitalize">pending</Badge>
      case 'assigned':
        return <Badge variant="outline" className="border-violet-500/20 bg-violet-500/10 text-violet-400 capitalize">assigned</Badge>
      case 'in_progress':
        return <Badge variant="outline" className="border-cyan-500/20 bg-cyan-500/10 text-cyan-400 capitalize">in progress</Badge>
      case 'submitted':
        return <Badge variant="outline" className="border-amber-500/20 bg-amber-500/10 text-amber-400 capitalize">submitted</Badge>
      case 'accepted':
        return <Badge variant="outline" className="border-green-500/20 bg-green-500/10 text-green-400 capitalize">accepted</Badge>
      case 'revision_requested':
        return <Badge variant="outline" className="border-red-500/20 bg-red-500/10 text-red-400 capitalize">revision</Badge>
      default:
        return <Badge variant="outline" className="capitalize">{status}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-zinc-900/40 p-4 border border-white/[0.06] rounded-2xl backdrop-blur-md">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setCurrentPage(1)
            }}
            className="pl-10 bg-zinc-950/50 border-white/10 rounded-xl text-zinc-200 focus:ring-violet-500/30"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Status selector */}
          <div className="flex items-center gap-1 bg-zinc-950/50 border border-white/10 rounded-xl px-2.5 h-10 w-full sm:w-auto">
            <Filter className="h-3.5 w-3.5 text-zinc-500" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="bg-transparent border-0 text-xs font-semibold text-zinc-300 focus:ring-0 cursor-pointer h-full w-full pr-8 py-0 focus-visible:outline-none"
            >
              <option value="all" className="bg-zinc-900">All Statuses</option>
              <option value="pending" className="bg-zinc-900">Pending</option>
              <option value="assigned" className="bg-zinc-900">Assigned</option>
              <option value="in_progress" className="bg-zinc-900">In Progress</option>
              <option value="submitted" className="bg-zinc-900">Submitted</option>
              <option value="accepted" className="bg-zinc-900">Accepted</option>
              <option value="revision_requested" className="bg-zinc-900">Revision</option>
            </select>
          </div>

          {isAdmin && (
            <Button
              onClick={() => setCreateModalOpen(true)}
              className="bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-semibold shadow-[0_4px_20px_rgba(124,58,237,0.3)] transition-all px-4 py-2 text-xs flex items-center gap-2 h-10 w-full sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              New Task
            </Button>
          )}
        </div>
      </div>

      {/* Bulk actions */}
      {isAdmin && selectedTasks.length > 0 && (
        <div className="flex items-center justify-between bg-violet-950/20 border border-violet-500/20 px-4 py-3 rounded-xl animate-in fade-in slide-in-from-top-2">
          <span className="text-xs text-violet-300 font-semibold">
            {selectedTasks.length} task{selectedTasks.length > 1 ? 's' : ''} selected
          </span>
          <Button
            variant="ghost"
            onClick={handleBulkDelete}
            className="text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg text-xs py-1 h-8 flex items-center gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Selected
          </Button>
        </div>
      )}

      {/* Main Grid: Desktop Table or Mobile Cards */}
      {paginatedTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 bg-zinc-900/20 border border-white/[0.06] rounded-3xl text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-zinc-800/40 border border-white/5 flex items-center justify-center text-zinc-500">
            <Inbox className="h-6 w-6" />
          </div>
          <div className="space-y-1.5 max-w-sm">
            <h3 className="text-sm font-semibold text-zinc-200">No tasks found</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              {search || statusFilter !== 'all'
                ? 'Try broadening your search criteria or resetting filters.'
                : 'Get started by creating your first product photography assignment.'}
            </p>
          </div>
          {isAdmin && !search && statusFilter === 'all' && (
            <Button
              onClick={() => setCreateModalOpen(true)}
              className="bg-violet-600/10 hover:bg-violet-600/20 text-violet-400 border border-violet-500/20 rounded-xl text-xs py-1.5 px-4 font-medium"
            >
              Create first task
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block bg-zinc-900/20 border border-white/[0.06] rounded-3xl overflow-hidden backdrop-blur-md shadow-2xl">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-white/[0.02] border-b border-white/[0.06] text-zinc-400 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  {isAdmin && (
                    <th className="py-4 px-6 w-10">
                      <input
                        type="checkbox"
                        checked={selectedTasks.length === paginatedTasks.length && paginatedTasks.length > 0}
                        onChange={handleSelectAll}
                        className="rounded border-white/10 bg-zinc-950 text-violet-600 focus:ring-violet-600/20 w-4 h-4 cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="py-4 px-6">Product</th>
                  <th className="py-4 px-6">Title</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6">Assignee</th>
                  <th className="py-4 px-6">Deadline</th>
                  <th className="py-4 px-6">Progress</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] text-zinc-300">
                {paginatedTasks.map((task) => {
                  const completedImages = task.generated_images.filter((img) => img.status === 'completed').length
                  const progressPct = Math.min(Math.round((completedImages / 8) * 100), 100)
                  const initials = task.profiles?.full_name
                    ? task.profiles.full_name.split(' ').map((n) => n[0]).join('').toUpperCase()
                    : task.profiles?.email?.[0].toUpperCase() || 'P'

                  return (
                    <tr
                      key={task.id}
                      className="group hover:bg-white/[0.01] transition-all cursor-pointer"
                      onClick={() => router.push(`/dashboard/ai-studio/${task.id}`)}
                    >
                      {isAdmin && (
                        <td className="py-4 px-6" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedTasks.includes(task.id)}
                            onChange={() => handleSelectTask(task.id)}
                            className="rounded border-white/10 bg-zinc-950 text-violet-600 focus:ring-violet-600/20 w-4 h-4 cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="py-4 px-6">
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-white/10 bg-zinc-950 flex-shrink-0 flex items-center justify-center">
                          {task.product_image_url ? (
                            <img
                              src={task.product_image_url}
                              alt={task.title}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover transition-transform group-hover:scale-105"
                            />
                          ) : (
                            <ImageIcon className="h-4 w-4 text-zinc-600" />
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 font-semibold text-zinc-100 max-w-[200px] truncate">
                        {task.title}
                      </td>
                      <td className="py-4 px-6">
                        {getStatusBadge(task.status)}
                      </td>
                      <td className="py-4 px-6">
                        {task.profiles ? (
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6 border border-white/10">
                              {task.profiles.avatar_url && (
                                <AvatarImage src={task.profiles.avatar_url} />
                              )}
                              <AvatarFallback className="bg-zinc-800 text-[10px] text-zinc-300 font-bold">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-zinc-300 max-w-[120px] truncate">
                              {task.profiles.full_name || task.profiles.email}
                            </span>
                          </div>
                        ) : (
                          <span className="text-zinc-500 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-zinc-400">
                        {task.deadline ? (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                            {new Date(task.deadline).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <div className="space-y-1.5 w-24">
                          <div className="flex justify-between text-[10px] font-semibold text-zinc-400">
                            <span>{completedImages}/8</span>
                            <span>{progressPct}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-violet-600 to-cyan-500 rounded-full"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger className="h-7 w-7 text-zinc-400 hover:text-zinc-100 rounded-lg hover:bg-white/5 flex items-center justify-center cursor-pointer border-none bg-transparent outline-none">
                            <MoreHorizontal className="h-4 w-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-zinc-900 border-white/10 rounded-xl text-zinc-300">
                            <DropdownMenuItem
                              onClick={() => router.push(`/dashboard/ai-studio/${task.id}`)}
                              className="focus:bg-violet-600 focus:text-white cursor-pointer"
                            >
                              <Eye className="mr-2 h-3.5 w-3.5" />
                              View detail
                            </DropdownMenuItem>
                            {isAdmin && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setAssignTarget({ id: task.id, title: task.title })
                                    setAssignModalOpen(true)
                                  }}
                                  className="focus:bg-violet-600 focus:text-white cursor-pointer"
                                >
                                  <UserCheck className="mr-2 h-3.5 w-3.5" />
                                  Assign user
                                </DropdownMenuItem>
                                <DropdownMenuSeparator className="bg-white/5" />
                                <DropdownMenuItem
                                  onClick={() => handleDeleteTask(task.id)}
                                  className="text-red-400 focus:bg-red-600 focus:text-white cursor-pointer"
                                >
                                  <Trash2 className="mr-2 h-3.5 w-3.5" />
                                  Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards View */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {paginatedTasks.map((task) => {
              const completedImages = task.generated_images.filter((img) => img.status === 'completed').length
              const progressPct = Math.min(Math.round((completedImages / 8) * 100), 100)
              const initials = task.profiles?.full_name
                ? task.profiles.full_name.split(' ').map((n) => n[0]).join('').toUpperCase()
                : task.profiles?.email?.[0].toUpperCase() || 'P'

              return (
                <div
                  key={task.id}
                  onClick={() => router.push(`/dashboard/ai-studio/${task.id}`)}
                  className="bg-zinc-900/30 border border-white/[0.06] rounded-2xl p-4 space-y-4 hover:border-white/10 transition-all cursor-pointer relative"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-white/10 bg-zinc-950 flex-shrink-0 flex items-center justify-center">
                      {task.product_image_url ? (
                        <img src={task.product_image_url} alt={task.title} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-zinc-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-zinc-100 truncate text-sm">{task.title}</h4>
                      <div className="flex items-center gap-1.5 mt-1">
                        {getStatusBadge(task.status)}
                        {task.deadline && (
                          <span className="text-[10px] text-zinc-500 flex items-center gap-0.5">
                            <Calendar className="h-3 w-3" />
                            {new Date(task.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()} className="absolute top-2 right-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger className="h-8 w-8 text-zinc-400 hover:text-zinc-100 rounded-lg hover:bg-white/5 flex items-center justify-center cursor-pointer border-none bg-transparent outline-none">
                          <MoreHorizontal className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-zinc-900 border-white/10 rounded-xl text-zinc-300">
                          <DropdownMenuItem
                            onClick={() => router.push(`/dashboard/ai-studio/${task.id}`)}
                            className="focus:bg-violet-600 focus:text-white cursor-pointer"
                          >
                            <Eye className="mr-2 h-3.5 w-3.5" />
                            View detail
                          </DropdownMenuItem>
                          {isAdmin && (
                            <>
                              <DropdownMenuItem
                                onClick={() => {
                                  setAssignTarget({ id: task.id, title: task.title })
                                  setAssignModalOpen(true)
                                }}
                                className="focus:bg-violet-600 focus:text-white cursor-pointer"
                              >
                                <UserCheck className="mr-2 h-3.5 w-3.5" />
                                Assign user
                              </DropdownMenuItem>
                              <DropdownMenuSeparator className="bg-white/5" />
                              <DropdownMenuItem
                                onClick={() => handleDeleteTask(task.id)}
                                className="text-red-400 focus:bg-red-600 focus:text-white cursor-pointer"
                              >
                                <Trash2 className="mr-2 h-3.5 w-3.5" />
                                Delete
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-semibold text-zinc-400">
                      <span>Image outputs ({completedImages}/8)</span>
                      <span>{progressPct}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-600 to-cyan-500 rounded-full"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.04] pt-3 text-[11px] text-zinc-500">
                    <span>Assignee:</span>
                    {task.profiles ? (
                      <div className="flex items-center gap-1.5 text-zinc-300 font-semibold">
                        <Avatar className="h-5 w-5 border border-white/10">
                          {task.profiles.avatar_url && <AvatarImage src={task.profiles.avatar_url} />}
                          <AvatarFallback className="bg-zinc-800 text-[8px] text-zinc-300 font-bold">{initials}</AvatarFallback>
                        </Avatar>
                        <span>{task.profiles.full_name || task.profiles.email}</span>
                      </div>
                    ) : (
                      <span className="text-zinc-500 italic">Unassigned</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-zinc-900/20 border border-white/[0.06] px-6 py-4 rounded-2xl backdrop-blur-md">
              <span className="text-xs text-zinc-500">
                Showing Page {currentPage} of {totalPages} ({filteredTasks.length} total tasks)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((c) => Math.max(1, c - 1))}
                  className="rounded-xl border-white/10 bg-zinc-950/40 text-zinc-400 hover:text-zinc-100 hover:bg-white/5 h-9 w-9"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((c) => Math.min(totalPages, c + 1))}
                  className="rounded-xl border-white/10 bg-zinc-950/40 text-zinc-400 hover:text-zinc-100 hover:bg-white/5 h-9 w-9"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Mounting Modals */}
      <CreateTaskModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        users={users}
        onSuccess={refreshTasks}
        actorId={actorProfile.id}
      />

      {assignTarget && (
        <AssignTaskModal
          open={assignModalOpen}
          onOpenChange={(op) => {
            setAssignModalOpen(op)
            if (!op) setAssignTarget(null)
          }}
          taskId={assignTarget.id}
          taskTitle={assignTarget.title}
          users={users}
          onSuccess={refreshTasks}
          actorId={actorProfile.id}
        />
      )}
    </div>
  )
}


