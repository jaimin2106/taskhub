'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Bell, Check, LoaderCircle, MailOpen, AlertCircle, Info, Calendar } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { AppNotification } from '@/types/supabase'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

interface NotificationCenterProps {
  userId: string
}

export function NotificationCenter({ userId }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  // Fetch initial notifications
  const fetchNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20)

      if (error) throw error
      setNotifications(data || [])
    } catch (err: any) {
      console.error('Failed to fetch notifications:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()

    // Subscribe to REALTIME notification changes
    const channel = supabase
      .channel(`user-notifications-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newNotif = payload.new as AppNotification
            setNotifications((prev) => [newNotif, ...prev])
            
            // Premium audio-less visual toast notification
            toast.info(newNotif.title, {
              description: newNotif.message,
              action: newNotif.action_url ? {
                label: 'View',
                onClick: () => window.location.href = newNotif.action_url!,
              } : undefined,
            })
          } else if (payload.eventType === 'UPDATE') {
            const updatedNotif = payload.new as AppNotification
            setNotifications((prev) =>
              prev.map((n) => (n.id === updatedNotif.id ? updatedNotif : n))
            )
          } else if (payload.eventType === 'DELETE') {
            const deletedNotif = payload.old as { id: string }
            setNotifications((prev) => prev.filter((n) => n.id !== deletedNotif.id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const markAsRead = async (id: string) => {
    try {
      const { error } = await (supabase.from('notifications') as any)
        .update({ is_read: true })
        .eq('id', id)

      if (error) throw error
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      )
    } catch (err: any) {
      toast.error('Could not mark notification as read')
    }
  }

  const markAllAsRead = async () => {
    if (unreadCount === 0) return
    try {
      const { error } = await (supabase.from('notifications') as any)
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false)

      if (error) throw error
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      toast.success('All notifications marked as read')
    } catch (err: any) {
      toast.error('Could not mark all as read')
    }
  }

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'task_assigned':
        return <Info className="h-4 w-4 text-violet-400" />
      case 'task_started':
        return <Info className="h-4 w-4 text-cyan-400" />
      case 'task_submitted':
        return <LoaderCircle className="h-4 w-4 text-amber-400" />
      case 'task_accepted':
        return <Check className="h-4 w-4 text-green-400" />
      case 'task_revision':
        return <AlertCircle className="h-4 w-4 text-red-400" />
      case 'deadline_warning':
        return <Calendar className="h-4 w-4 text-rose-500 animate-pulse" />
      default:
        return <Info className="h-4 w-4 text-zinc-400" />
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="relative text-zinc-400 hover:text-zinc-100 p-2 cursor-pointer border-none bg-transparent flex items-center justify-center rounded-lg hover:bg-white/5 outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <Badge
            variant="destructive"
            className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 min-w-[20px] h-5 flex items-center justify-center text-[10px] font-bold bg-violet-600 border border-zinc-950 text-white rounded-full transition-transform hover:scale-105"
          >
            {unreadCount}
          </Badge>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-80 md:w-96 p-0 bg-zinc-900/95 border-white/10 backdrop-blur-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2"
      >
        <div className="flex items-center justify-between px-4 py-3 bg-zinc-950/40 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-zinc-100">Notifications</span>
            {unreadCount > 0 && (
              <span className="text-xs bg-violet-500/10 border border-violet-500/20 text-violet-400 px-2 py-0.5 rounded-full">
                {unreadCount} new
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1 text-xs text-violet-400 hover:text-violet-300 transition-colors"
            >
              <MailOpen className="h-3 w-3" />
              Mark all as read
            </button>
          )}
        </div>

        <ScrollArea className="h-[350px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <LoaderCircle className="h-6 w-6 animate-spin text-violet-500" />
              <span className="text-xs text-zinc-500">Loading notifications...</span>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <div className="w-10 h-10 rounded-full bg-zinc-800/40 border border-white/5 flex items-center justify-center mb-3">
                <Bell className="h-5 w-5 text-zinc-600" />
              </div>
              <p className="text-sm text-zinc-300 font-medium">All caught up!</p>
              <p className="text-xs text-zinc-500 mt-1">
                You will see workflow alerts and generation updates here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`group relative flex items-start gap-3 p-4 transition-all hover:bg-white/[0.02] ${
                    !notification.is_read ? 'bg-violet-500/[0.02]' : ''
                  }`}
                >
                  <div className="mt-0.5 flex-shrink-0 w-8 h-8 rounded-lg bg-zinc-800/60 border border-white/5 flex items-center justify-center">
                    {getIcon(notification.type)}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs font-semibold ${!notification.is_read ? 'text-zinc-100' : 'text-zinc-300'}`}>
                        {notification.title}
                      </p>
                      <span className="text-[10px] text-zinc-500 whitespace-nowrap">
                        {new Date(notification.created_at).toLocaleTimeString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {notification.message}
                    </p>
                    {notification.action_url && (
                      <Link
                        href={notification.action_url}
                        className="inline-flex items-center gap-0.5 text-xs text-violet-400 hover:text-violet-300 font-medium pt-1"
                        onClick={() => markAsRead(notification.id)}
                      >
                        Open task
                      </Link>
                    )}
                  </div>
                  {!notification.is_read && (
                    <button
                      onClick={() => markAsRead(notification.id)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 rounded-md bg-zinc-800 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-zinc-100"
                      title="Mark as read"
                    >
                      <Check className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        <div className="px-4 py-2 bg-zinc-950/40 border-t border-white/10 text-center">
          <Link
            href="/dashboard/tasks"
            className="text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Manage all active tasks
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

