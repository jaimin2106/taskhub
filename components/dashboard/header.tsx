import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/supabase'
import { NotificationCenter } from '@/components/notifications/notification-center'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { LogOut, Shield, User, FolderKanban } from 'lucide-react'

export async function DashboardHeader() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single() as { data: Profile | null; error: unknown }

  async function handleSignOut() {
    'use server'
    const supabaseServer = await createClient()
    await supabaseServer.auth.signOut()
    redirect('/login')
  }

  const isAdmin = profile?.role === 'admin'
  const initials = profile?.full_name 
    ? profile.full_name.split(' ').map((n) => n[0]).join('').toUpperCase()
    : user.email?.[0].toUpperCase() || 'U'

  return (
    <header className="sticky top-0 z-40 w-full bg-zinc-950/60 backdrop-blur-md border-b border-white/[0.06] transition-all">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand logo & Navigation */}
        <div className="flex items-center gap-6">
          <Link href={isAdmin ? '/dashboard/admin' : '/dashboard'} className="flex items-center gap-2 group">
            <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center transition-all group-hover:scale-105 shadow-[0_0_20px_rgba(124,58,237,0.3)]">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-white">
                <path d="M2 7L5.5 10.5L12 3.5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="text-base font-bold text-zinc-50 tracking-tight group-hover:text-white transition-colors">
              TaskHub
            </span>
          </Link>

          <span className="h-4 w-px bg-white/10 hidden sm:inline" />

          {/* Navigation Links */}
          <nav className="hidden sm:flex items-center gap-4 text-xs font-medium">
            <Link
              href={isAdmin ? '/dashboard/admin' : '/dashboard'}
              className="text-zinc-400 hover:text-zinc-100 transition-colors py-1.5 px-2.5 rounded-lg hover:bg-white/5"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/tasks"
              className="flex items-center gap-1.5 text-zinc-400 hover:text-zinc-100 transition-colors py-1.5 px-2.5 rounded-lg hover:bg-white/5"
            >
              <FolderKanban className="h-3.5 w-3.5" />
              Tasks
            </Link>
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-4">
          {/* Role Badge */}
          {isAdmin ? (
            <Badge variant="outline" className="hidden md:inline-flex items-center gap-1 border-amber-500/20 bg-amber-500/10 text-amber-400 py-0.5 px-2.5 rounded-full text-[10px] font-semibold tracking-wider uppercase">
              <Shield className="h-3 w-3" />
              Admin
            </Badge>
          ) : (
            <Badge variant="outline" className="hidden md:inline-flex items-center gap-1 border-violet-500/20 bg-violet-500/10 text-violet-400 py-0.5 px-2.5 rounded-full text-[10px] font-semibold tracking-wider uppercase">
              <User className="h-3 w-3" />
              User
            </Badge>
          )}

          {/* Real-time Notifications */}
          <NotificationCenter userId={user.id} />

          {/* Profile details */}
          <div className="flex items-center gap-3">
            <div className="flex-col text-right hidden lg:flex">
              <span className="text-xs font-semibold text-zinc-200">
                {profile?.full_name || 'User Profile'}
              </span>
              <span className="text-[10px] text-zinc-500 leading-none">
                {profile?.email || user.email}
              </span>
            </div>
            <Avatar className="h-8 w-8 border border-white/10 ring-2 ring-violet-500/10 hover:ring-violet-500/30 transition-all cursor-pointer">
              {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={profile.full_name || 'Avatar'} />}
              <AvatarFallback className="bg-zinc-800 text-zinc-200 font-semibold text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>
          </div>

          <span className="h-4 w-px bg-white/10 hidden xs:inline" />

          {/* Sign Out Button */}
          <form action={handleSignOut}>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-semibold text-zinc-400 transition-all hover:text-zinc-50 hover:bg-white/5 hover:border-white/20 active:scale-95"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">Sign out</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}
