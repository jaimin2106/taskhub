'use client'

import { useState } from 'react'
import { MoreHorizontal, Mail, Calendar, FolderKanban, Shield, User, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { updateUserRole } from '@/lib/admin-actions'
import { toast } from 'sonner'
import type { Role } from '@/types/supabase'

interface ProfileWithTasks {
  id: string
  full_name: string | null
  email: string
  role: Role
  created_at: string
  assigned_tasks?: { status: string }[]
  submitted_tasks?: { status: string }[]
}

interface UsersTableProps {
  profiles: ProfileWithTasks[]
  currentUserId: string
}

export function UsersTable({ profiles, currentUserId }: UsersTableProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const handleRoleChange = async (userId: string, newRole: Role) => {
    try {
      setUpdatingId(userId)
      await updateUserRole(userId, newRole)
      toast.success(`User role updated to ${newRole}`)
    } catch (error: any) {
      toast.error(error.message || 'Failed to update user role')
    } finally {
      setUpdatingId(null)
    }
  }

  if (!profiles || profiles.length === 0) {
    return (
      <div className="px-6 py-12 text-center text-zinc-500 text-sm">
        No users found.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-white/[0.06] bg-zinc-950/40">
            <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">User</th>
            <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Role</th>
            <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Assignments</th>
            <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Completed</th>
            <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Joined</th>
            <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.04]">
          {profiles.map((profile) => {
            const assignedCount = profile.assigned_tasks?.length || 0
            const completedCount = profile.assigned_tasks?.filter((t) => t.status === 'accepted' || t.status === 'submitted').length || 0
            const isCurrentUser = profile.id === currentUserId
            const isUpdating = updatingId === profile.id

            return (
              <tr key={profile.id} className="hover:bg-zinc-800/20 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 font-bold text-xs uppercase">
                      {profile.full_name ? profile.full_name.charAt(0) : profile.email.charAt(0)}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-zinc-200">
                        {profile.full_name || 'Unnamed User'}
                        {isCurrentUser && <span className="ml-2 text-[10px] text-zinc-500 font-normal">(You)</span>}
                      </div>
                      <div className="text-[10px] text-zinc-500 flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        {profile.email}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  {/* Role Dropdown */}
                  <div className="relative inline-block">
                    <select
                      value={profile.role}
                      disabled={isCurrentUser || isUpdating}
                      onChange={(e) => handleRoleChange(profile.id, e.target.value as Role)}
                      className={`appearance-none outline-none border rounded-full px-3 py-1 pr-8 text-[10px] font-semibold tracking-wide transition-all cursor-pointer ${profile.role === 'admin'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
                          : 'bg-zinc-800/50 text-zinc-400 border-white/5 hover:bg-zinc-800'
                        } ${isCurrentUser ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <option value="user" className="bg-zinc-900 text-zinc-200 font-medium">User</option>
                      <option value="admin" className="bg-zinc-900 text-amber-400 font-medium">Admin</option>
                    </select>
                    {/* Custom Dropdown Arrow */}
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5">
                      {isUpdating ? (
                        <Loader2 className="h-3 w-3 animate-spin text-zinc-400" />
                      ) : (
                        <svg className="h-3 w-3 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-300 font-medium">
                    <FolderKanban className="w-3.5 h-3.5 text-cyan-400" />
                    {assignedCount} Tasks
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-xs text-zinc-300 font-medium">
                    <span className="text-green-400">{completedCount}</span> / {assignedCount}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(profile.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/50 rounded-lg">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
