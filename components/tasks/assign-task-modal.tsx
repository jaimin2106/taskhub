'use client'

import { useState } from 'react'
import { UserCheck, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { assignTask, assignTaskToAll } from '@/lib/tasks-actions'
import type { Profile } from '@/types/supabase'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface AssignTaskModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  taskId: string
  taskTitle: string
  users: Profile[]
  onSuccess: () => void
  actorId: string
}

export function AssignTaskModal({
  open,
  onOpenChange,
  taskId,
  taskTitle,
  users,
  onSuccess,
  actorId,
}: AssignTaskModalProps) {
  const [selectedUserId, setSelectedUserId] = useState<string>('')
  const [specificEmail, setSpecificEmail] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const handleAssign = async () => {
    if (!selectedUserId) {
      toast.error('Please select a user')
      return
    }

    setLoading(true)
    try {
      if (selectedUserId === 'specific_email') {
        const user = users.find((u) => u.email.toLowerCase() === specificEmail.toLowerCase().trim())
        if (!user) {
          toast.error('No registered user found with that email address.')
          setLoading(false)
          return
        }
        await assignTask(supabase, actorId, taskId, user.id)
      } else if (selectedUserId === 'all_users') {
        const userIds = users.filter((u) => u.role !== 'admin').map((u) => u.id)
        if (userIds.length > 0) {
          await assignTaskToAll(supabase, actorId, taskId, userIds)
        } else {
          toast.error('No creatives available to assign')
          setLoading(false)
          return
        }
      } else {
        await assignTask(supabase, actorId, taskId, selectedUserId)
      }
      toast.success('Task successfully assigned')
      onSuccess()
      onOpenChange(false)
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || 'Failed to assign task')
    } finally {
      setLoading(false)
    }
  }

  const creatives = users.filter((u) => u.role !== 'admin')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-6 bg-zinc-900 border-white/10 backdrop-blur-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-1.5 text-violet-400 text-xs font-semibold uppercase tracking-wider">
            <UserCheck className="h-3.5 w-3.5" />
            Workflow Assignment
          </div>
          <DialogTitle className="text-xl font-bold text-zinc-50 leading-none">
            Assign Creative Artist
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            Select a designer or photographer to assign to task: <strong className="text-zinc-300 font-semibold">"{taskTitle}"</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-3 pb-2">
          <div className="space-y-2">
            <Label htmlFor="assignee" className="text-xs font-semibold text-zinc-200">
              Select Assignee
            </Label>
            <Select onValueChange={(val) => setSelectedUserId(val as string)}>
              <SelectTrigger className="bg-zinc-950/50 border-white/10 rounded-xl text-zinc-100 h-11 focus:ring-2 focus:ring-violet-500/20">
                <SelectValue placeholder="Select designer/photographer..." />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-white/10 text-zinc-100 rounded-xl">
                {creatives.length === 0 ? (
                  <SelectItem value="none" disabled>
                    No designers available
                  </SelectItem>
                ) : (
                  <>
                    <SelectItem value="all_users" className="focus:bg-violet-600 focus:text-white">
                      All Users (Broadcast)
                    </SelectItem>
                    <SelectItem value="specific_email" className="focus:bg-violet-600 focus:text-white">
                      Specific Email Address
                    </SelectItem>
                    {creatives.map((user) => (
                      <SelectItem
                        key={user.id}
                        value={user.id}
                        className="focus:bg-violet-600 focus:text-white"
                      >
                        {user.full_name || user.email}
                      </SelectItem>
                    ))}
                  </>
                )}
              </SelectContent>
            </Select>
          </div>

          {selectedUserId === 'specific_email' && (
            <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2">
              <Label htmlFor="specific_email" className="text-xs font-semibold text-zinc-200">
                Email Address
              </Label>
              <input
                id="specific_email"
                type="email"
                placeholder="Enter user's registered email..."
                value={specificEmail}
                onChange={(e) => setSpecificEmail(e.target.value)}
                className="flex h-11 w-full bg-zinc-950/50 border border-white/10 rounded-xl px-3 py-2 text-zinc-100 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600"
              />
            </div>
          )}
        </div>

        <DialogFooter className="pt-4 border-t border-white/5 gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-white/5 hover:bg-white/5 hover:text-zinc-100 text-zinc-400 text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={loading || !selectedUserId}
            onClick={handleAssign}
            className="bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-semibold shadow-[0_4px_20px_rgba(124,58,237,0.35)] hover:shadow-[0_4px_25px_rgba(124,58,237,0.5)] transition-all px-6 text-xs flex items-center gap-2"
          >
            {loading && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
            {loading ? 'Assigning...' : 'Assign User'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

