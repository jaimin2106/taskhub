import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export function useTasksRealtime() {
  const queryClient = useQueryClient()
  const supabase = createClient()

  useEffect(() => {
    const channelId = `tasks_changes_${Math.random().toString(36).substring(7)}`
    const channel = supabase.channel(channelId)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['tasks'] })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [queryClient, supabase])
}

export function useAdminTasks() {
  const supabase = createClient()

  return useQuery({
    queryKey: ['tasks', 'admin'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          assignee:profiles!tasks_assigned_to_fkey(id, full_name, email, avatar_url),
          creator:profiles!tasks_created_by_fkey(id, full_name, email, avatar_url),
          generated_images(id, status, type)
        `)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data as any[]
    }
  })
}

export function useUserTasks(userId: string) {
  const supabase = createClient()

  return useQuery({
    queryKey: ['tasks', 'user', userId],
    queryFn: async () => {
      if (!userId) return []
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          assignee:profiles!tasks_assigned_to_fkey(id, full_name, email, avatar_url),
          creator:profiles!tasks_created_by_fkey(id, full_name, email, avatar_url),
          generated_images(id, status, type)
        `)
        .eq('assigned_to', userId)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data as any[]
    },
    enabled: !!userId,
  })
}

export function useBroadcastTasks() {
  const supabase = createClient()

  return useQuery({
    queryKey: ['tasks', 'broadcast'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          creator:profiles!tasks_created_by_fkey(id, full_name, email, avatar_url)
        `)
        .eq('status', 'broadcast')
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data as any[]
    }
  })
}
