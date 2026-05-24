import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { DashboardHeader } from '@/components/dashboard/header'
import { ArrowLeft, User, ShieldCheck, Bell, Palette, LogOut, Settings as SettingsIcon } from 'lucide-react'
import type { Profile } from '@/types/supabase'
import { Button } from '@/components/ui/button'

export const metadata = {
  title: 'Admin Settings — TaskHub',
  description: 'Manage administrative settings and preferences.',
}

export default async function AdminSettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single() as { data: Profile | null; error: unknown }

  if (currentProfile?.role !== 'admin') redirect('/dashboard')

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
              <h1 className="text-3xl font-extrabold text-zinc-50 tracking-tight leading-none flex items-center gap-3">
                <SettingsIcon className="w-8 h-8 text-zinc-400" />
                Administrative Settings
              </h1>
              <p className="text-xs text-zinc-400">
                Manage your operations profile, security preferences, and system configuration.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Sidebar Navigation */}
          <div className="md:col-span-1 space-y-1">
            {[
              { id: 'profile', label: 'Profile', icon: User, active: true },
              { id: 'security', label: 'Security & Access', icon: ShieldCheck, active: false },
              { id: 'notifications', label: 'Alert Preferences', icon: Bell, active: false },
              { id: 'appearance', label: 'Theme & UI', icon: Palette, active: false },
            ].map((tab) => (
              <button
                key={tab.id}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  tab.active
                    ? 'bg-zinc-800/50 text-zinc-100 border border-white/10 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50'
                }`}
              >
                <tab.icon className={`w-4 h-4 ${tab.active ? 'text-violet-400' : 'text-zinc-500'}`} />
                {tab.label}
              </button>
            ))}

            <div className="pt-6 mt-6 border-t border-white/[0.04]">
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-500/10 hover:text-red-400 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </form>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="md:col-span-3 space-y-6">
            
            <div className="bg-zinc-900/20 border border-white/[0.06] rounded-3xl p-8 backdrop-blur-md space-y-8">
              <div>
                <h2 className="text-lg font-bold text-zinc-200">Profile Configuration</h2>
                <p className="text-sm text-zinc-500 mt-1">Manage your administrative identity and contact details.</p>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-2xl bg-zinc-800/50 border border-white/10 flex items-center justify-center shadow-inner">
                    <span className="text-2xl font-black text-zinc-400 uppercase">
                      {currentProfile?.full_name ? currentProfile.full_name.charAt(0) : currentProfile?.email.charAt(0)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <Button variant="outline" className="border-white/10 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white h-9 px-4 text-xs font-bold rounded-xl">
                      Change Avatar
                    </Button>
                    <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">JPG, GIF or PNG. Max size of 800K</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Full Name</label>
                    <input 
                      type="text" 
                      defaultValue={currentProfile?.full_name || ''} 
                      className="w-full bg-zinc-950/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Email Address</label>
                    <input 
                      type="email" 
                      defaultValue={currentProfile?.email || ''} 
                      readOnly
                      className="w-full bg-zinc-950/50 border border-white/5 rounded-xl px-4 py-2.5 text-sm text-zinc-500 opacity-70 cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-white/[0.04] flex justify-end">
                <Button className="bg-white text-zinc-950 hover:bg-zinc-200 rounded-xl text-xs font-bold px-6 shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                  Save Changes
                </Button>
              </div>
            </div>

            <div className="bg-amber-500/5 border border-amber-500/10 rounded-3xl p-8 backdrop-blur-md flex items-start gap-4">
              <ShieldCheck className="w-6 h-6 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-amber-200">Security Clearance</h3>
                <p className="text-xs text-amber-200/60 leading-relaxed">
                  You are currently authenticated with <span className="font-bold text-amber-400">Administrator Clearance</span>. 
                  This grants you unrestricted access to user management, system metrics, and task lifecycles. 
                  Please ensure you log out when accessing TaskHub from a shared terminal.
                </p>
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  )
}
