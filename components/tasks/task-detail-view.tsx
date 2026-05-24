'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Sparkles,
  Calendar,
  ArrowLeft,
  CircleCheck,
  TriangleAlert,
  LoaderCircle,
  Trash2,
  Eye,
  Send,
  Upload,
  Search,
  X,
  Star,
  Layers,
  Wand2,
  CircleUser,
  ChevronDown,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  submitTask,
  acceptTask,
  requestRevision,
  logAudit,
} from '@/lib/tasks-actions'
import type { Task, Profile, GeneratedImage, AuditLog } from '@/types/supabase'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
interface TaskDetailViewProps {
  task: Task & {
    profiles: { id: string; full_name: string | null; email: string; avatar_url: string | null } | null
  }
  actorProfile: Profile
  users: Profile[]
  initialImages: GeneratedImage[]
  initialActivity: AuditLog[]
}

// ─────────────────────────────────────────────
// PRESET DEFINITIONS
// ─────────────────────────────────────────────
const PRESETS = [
  {
    key: 'white_background' as const,
    category: 'white_background' as const,
    label: 'White Catalog',
    categoryLabel: 'White Background',
    icon: Star,
    color: 'from-zinc-100/10 to-zinc-100/5',
    accent: 'border-zinc-100/20 text-zinc-100',
    glowColor: 'shadow-zinc-100/10',
    description: 'Studio catalog cutout',
    bgPreview: 'bg-gradient-to-br from-zinc-100 to-zinc-200',
    prompt: 'Studio lighting, pure white background #ffffff, commercial jewelry photography, product focus, soft contact shadow, 8k resolution',
  },
  {
    key: 'carrara_marble' as const,
    category: 'theme_background' as const,
    label: 'Carrara Marble',
    categoryLabel: 'Theme Background',
    icon: Layers,
    color: 'from-slate-400/10 to-slate-300/5',
    accent: 'border-slate-400/30 text-slate-300',
    glowColor: 'shadow-slate-400/10',
    description: 'Luxury marble surface',
    bgPreview: 'bg-gradient-to-br from-slate-300 to-slate-500',
    prompt: 'resting on a sleek white Carrara marble block, soft ambient lighting, high-end editorial display, photorealistic',
  },
  {
    key: 'royal_velvet' as const,
    category: 'theme_background' as const,
    label: 'Royal Velvet',
    categoryLabel: 'Theme Background',
    icon: Layers,
    color: 'from-violet-800/20 to-violet-900/10',
    accent: 'border-violet-500/30 text-violet-300',
    glowColor: 'shadow-violet-500/20',
    description: 'Dark plush velvet cloth',
    bgPreview: 'bg-gradient-to-br from-violet-700 to-purple-900',
    prompt: 'nestled on dark royal purple plush velvet cloth, rich folds, moody golden hour light, luxury jewelry catalog',
  },
  {
    key: 'liquid_gold' as const,
    category: 'creative_background' as const,
    label: 'Liquid Gold',
    categoryLabel: 'Creative Background',
    icon: Wand2,
    color: 'from-amber-500/20 to-amber-900/10',
    accent: 'border-amber-400/30 text-amber-300',
    glowColor: 'shadow-amber-400/20',
    description: 'Floating gold ripples',
    bgPreview: 'bg-gradient-to-br from-amber-400 to-yellow-700',
    prompt: 'surrounded by floating ripples of liquid gold, dark obsidian reflective surface, dramatic studio backlight, cinematic',
  },
  {
    key: 'holographic_cyber' as const,
    category: 'creative_background' as const,
    label: 'Holographic Cyber',
    categoryLabel: 'Creative Background',
    icon: Wand2,
    color: 'from-cyan-500/20 to-pink-800/10',
    accent: 'border-cyan-400/30 text-cyan-300',
    glowColor: 'shadow-cyan-400/20',
    description: 'Neon prism light',
    bgPreview: 'bg-gradient-to-br from-cyan-400 via-fuchsia-500 to-pink-600',
    prompt: 'resting on a glass prism, neon pink and cyan light refractions, futuristic glowing ambient haze',
  },
  {
    key: 'model_front' as const,
    category: 'model_wearing' as const,
    label: 'Model — Front',
    categoryLabel: 'Model Wearing',
    icon: CircleUser,
    color: 'from-rose-500/20 to-rose-900/10',
    accent: 'border-rose-400/30 text-rose-300',
    glowColor: 'shadow-rose-400/20',
    description: 'Front portrait, silk dress',
    bgPreview: 'bg-gradient-to-br from-rose-300 to-rose-600',
    prompt: 'worn by an elegant female model, front portrait angle, soft studio depth of field, minimalist beige silk dress',
  },
  {
    key: 'model_side' as const,
    category: 'model_wearing' as const,
    label: 'Model — Profile',
    categoryLabel: 'Model Wearing',
    icon: CircleUser,
    color: 'from-orange-500/20 to-orange-900/10',
    accent: 'border-orange-400/30 text-orange-300',
    glowColor: 'shadow-orange-400/20',
    description: 'Side profile, rim light',
    bgPreview: 'bg-gradient-to-br from-orange-300 to-red-600',
    prompt: 'side profile view of an elegant model wearing the jewelry, dramatic sunset rim lighting',
  },
  {
    key: 'model_macro' as const,
    category: 'model_wearing' as const,
    label: 'Model — Macro',
    categoryLabel: 'Model Wearing',
    icon: CircleUser,
    color: 'from-pink-500/20 to-pink-900/10',
    accent: 'border-pink-400/30 text-pink-300',
    glowColor: 'shadow-pink-400/20',
    description: 'Extreme close-up detail',
    bgPreview: 'bg-gradient-to-br from-pink-300 to-pink-700',
    prompt: 'macro close-up shot of model neck/hand, extreme detail, soft skin texture, highlighting jewelry facets',
  },
]

const CATEGORY_REQUIREMENTS = {
  white_background:   { label: 'White Background',    min: 1 },
  theme_background:   { label: 'Theme Backgrounds',   min: 2 },
  creative_background:{ label: 'Creative Backgrounds', min: 2 },
  model_wearing:      { label: 'Model Wearing',        min: 3 },
}

const SCAN_STEPS = [
  'Scanning product contours…',
  'Extracting depth mask (ControlNet Canny)…',
  'Compositing onto scene canvas…',
  'Blending reflections & shadows…',
  'Finalising export…',
]

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  white_background:    Star,
  theme_background:    Layers,
  creative_background: Wand2,
  model_wearing:       CircleUser,
}

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
export function TaskDetailView({
  task: initialTask,
  actorProfile,
  users,
  initialImages,
  initialActivity,
}: TaskDetailViewProps) {
  const [task, setTask] = useState(initialTask)
  const [images, setImages] = useState<GeneratedImage[]>(initialImages)
  const [actionLoading, setActionLoading] = useState(false)
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)

  // Preset picker state
  const [selectedPreset, setSelectedPreset] = useState(PRESETS[0])
  const [presetOpen, setPresetOpen] = useState(false)

  // Upload / processing states
  const [uploading, setUploading] = useState(false)
  const [scanStep, setScanStep] = useState(0)
  const scanInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  // Drag-over state for dropzone
  const [dragOver, setDragOver] = useState(false)

  // Dialog states
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false)
  const [submitNotes, setSubmitNotes] = useState('')
  const [revisionDialogOpen, setRevisionDialogOpen] = useState(false)
  const [revisionNotes, setRevisionNotes] = useState('')

  const router = useRouter()
  const supabase = createClient()
  const isAdmin = actorProfile.role === 'admin'

  // ── counters ──────────────────────────────
  const whiteCount    = images.filter(i => i.type === 'white_background'    && i.status === 'completed').length
  const themeCount    = images.filter(i => i.type === 'theme_background'    && i.status === 'completed').length
  const creativeCount = images.filter(i => i.type === 'creative_background' && i.status === 'completed').length
  const modelCount    = images.filter(i => i.type === 'model_wearing'       && i.status === 'completed').length
  const totalCompleted = whiteCount + themeCount + creativeCount + modelCount
  const progressPct = Math.min(Math.round((totalCompleted / 8) * 100), 100)
  const allMet = (
    whiteCount    >= CATEGORY_REQUIREMENTS.white_background.min &&
    themeCount    >= CATEGORY_REQUIREMENTS.theme_background.min &&
    creativeCount >= CATEGORY_REQUIREMENTS.creative_background.min &&
    modelCount    >= CATEGORY_REQUIREMENTS.model_wearing.min
  )

  // ── realtime sync ─────────────────────────
  const refreshAll = useCallback(async () => {
    try {
      const { data: updatedTask } = await supabase
        .from('tasks')
        .select('*, profiles:assigned_to(id, full_name, email, avatar_url)')
        .eq('id', task.id)
        .single() as { data: any }
      if (updatedTask) setTask(updatedTask)

      const { data: updatedImages } = await supabase
        .from('generated_images')
        .select('*')
        .eq('task_id', task.id)
        .order('created_at', { ascending: false })
      if (updatedImages) setImages(updatedImages)
    } catch (err) {
      console.error('Failed to sync details:', err)
    }
  }, [task.id])

  useEffect(() => {
    const channelId = `task-detail-${task.id}-${Math.random().toString(36).substring(7)}`
    const channel = supabase
      .channel(channelId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks',            filter: `id=eq.${task.id}` },       () => { refreshAll() })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'generated_images', filter: `task_id=eq.${task.id}` }, () => { refreshAll() })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [task.id, refreshAll])

  // ── scan animation ────────────────────────
  const startScan = () => {
    setScanStep(0)
    let step = 0
    scanInterval.current = setInterval(() => {
      step = (step + 1) % SCAN_STEPS.length
      setScanStep(step)
    }, 1800)
  }
  const stopScan = () => {
    if (scanInterval.current) clearInterval(scanInterval.current)
    scanInterval.current = null
  }

  // ── upload handler ────────────────────────
  const handleUpload = async (file: File) => {
    if (!file || uploading) return
    setUploading(true)
    startScan()

    // Auto-start task if needed
    if (task.status === 'assigned' || task.status === 'broadcast') {
      await (supabase.from('tasks') as any).update({
        status: 'in_progress',
        assigned_to: actorProfile.id,
        updated_at: new Date().toISOString(),
      }).eq('id', task.id)
      setTask(prev => ({ ...prev, status: 'in_progress', assigned_to: actorProfile.id }))
    }

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${task.id}/${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('generated-assets')
        .upload(fileName, file)
      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('generated-assets')
        .getPublicUrl(fileName)

      const { data: newImage, error: insertError } = await (supabase.from('generated_images') as any)
        .insert({
          task_id: task.id,
          type: selectedPreset.category,
          url: publicUrl,
          status: 'completed',
          metadata: { filename: file.name, size: file.size, preset: selectedPreset.key },
        })
        .select().single()

      if (insertError || !newImage) throw new Error('Database insertion failed')

      await logAudit(supabase, actorProfile.id, 'task', 'uploaded', {
        task_id: task.id,
        image_id: newImage.id,
        category: selectedPreset.category,
        preset: selectedPreset.key,
      })

      toast.success(`"${selectedPreset.label}" uploaded successfully!`)
      refreshAll()
    } catch (err: any) {
      toast.error(err.message || 'Upload failed')
    } finally {
      stopScan()
      setUploading(false)
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleUpload(file)
    if (e.target) e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleUpload(file)
  }

  // ── delete ────────────────────────────────
  const handleDeleteImage = async (imageId: string) => {
    if (!confirm('Remove this output from the gallery?')) return
    try {
      await (supabase.from('generated_images') as any).delete().eq('id', imageId)
      toast.success('Output removed')
      refreshAll()
    } catch {
      toast.error('Failed to delete')
    }
  }

  // ── submit ────────────────────────────────
  const handleSubmitWorkspace = async () => {
    setActionLoading(true)
    try {
      await submitTask(supabase, actorProfile.id, task.id, submitNotes || null)
      toast.success('Workspace submitted for review!')
      setSubmitDialogOpen(false)
      refreshAll()
    } catch (err: any) {
      toast.error(err.message || 'Could not submit')
    } finally {
      setActionLoading(false)
    }
  }

  // ── accept ────────────────────────────────
  const handleAcceptWorkspace = async () => {
    if (!confirm('Approve this submission? Deliverables will be locked permanently.')) return
    setActionLoading(true)
    try {
      await acceptTask(supabase, actorProfile.id, task.id)
      toast.success('Workspace approved and locked.')
      refreshAll()
    } catch (err: any) {
      toast.error(err.message || 'Could not approve')
    } finally {
      setActionLoading(false)
    }
  }

  // ── revision ──────────────────────────────
  const handleRequestRevision = async () => {
    if (!revisionNotes.trim()) { toast.error('Feedback notes are required'); return }
    setActionLoading(true)
    try {
      await requestRevision(supabase, actorProfile.id, task.id, revisionNotes)
      toast.success('Revision request sent to designer.')
      setRevisionDialogOpen(false)
      refreshAll()
    } catch (err: any) {
      toast.error(err.message || 'Could not request revision')
    } finally {
      setActionLoading(false)
    }
  }

  // ── status badge ──────────────────────────
  const getStatusBadge = (status: Task['status']) => {
    const map: Record<string, { cls: string; label: string }> = {
      pending:             { cls: 'border-zinc-800 bg-zinc-900/60 text-zinc-400',        label: 'Pending' },
      assigned:            { cls: 'border-violet-500/20 bg-violet-500/10 text-violet-400', label: 'Assigned' },
      broadcast:           { cls: 'border-blue-500/20 bg-blue-500/10 text-blue-400',      label: 'Available to Claim' },
      in_progress:         { cls: 'border-cyan-500/20 bg-cyan-500/10 text-cyan-400',       label: 'In Progress' },
      submitted:           { cls: 'border-amber-500/20 bg-amber-500/10 text-amber-400',    label: 'Submitted' },
      accepted:            { cls: 'border-green-500/20 bg-green-500/10 text-green-400',    label: 'Accepted ✓' },
      revision_requested:  { cls: 'border-red-500/20 bg-red-500/10 text-red-400',          label: 'Revision Requested' },
    }
    const s = map[status] ?? { cls: '', label: status }
    return <Badge variant="outline" className={`${s.cls} capitalize text-[10px] px-2 py-0.5`}>{s.label}</Badge>
  }

  // ── grouped images for admin gallery ──────
  const groupedImages = Object.entries(CATEGORY_REQUIREMENTS).reduce((acc, [cat]) => {
    acc[cat] = images.filter(img => img.type === cat)
    return acc
  }, {} as Record<string, GeneratedImage[]>)

  // ─────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* ── BREADCRUMB ── */}
      <button
        onClick={() => router.push(isAdmin ? '/dashboard/admin' : '/dashboard')}
        className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition-colors group"
      >
        <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
        Back to Dashboard
      </button>

      {/* ── HEADER ── */}
      <div className="flex flex-col md:flex-row items-start justify-between gap-4 bg-zinc-900/40 border border-white/[0.06] p-6 rounded-3xl backdrop-blur-md">
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-2xl font-bold text-zinc-50 tracking-tight truncate">{task.title}</h2>
            {getStatusBadge(task.status)}
          </div>
          <div className="flex items-center gap-5 text-xs text-zinc-500 flex-wrap">
            {task.deadline && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Due {new Date(task.deadline).toLocaleDateString('en-US', { dateStyle: 'medium' })}
              </span>
            )}
            {task.profiles
              ? <span>Assignee: <span className="text-zinc-300">{task.profiles.full_name || task.profiles.email}</span></span>
              : <span className="text-zinc-600">Unassigned</span>
            }
          </div>
        </div>

        {/* Overall progress chip (user only) */}
        {!isAdmin && (
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Progress</p>
              <p className={`text-lg font-bold ${allMet ? 'text-green-400' : 'text-violet-400'}`}>{totalCompleted}<span className="text-zinc-600 text-sm font-normal">/8</span></p>
            </div>
            {/* Circular progress ring */}
            <svg className="h-12 w-12 -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="3"/>
              <circle
                cx="18" cy="18" r="14" fill="none"
                stroke={allMet ? '#22c55e' : '#7c3aed'}
                strokeWidth="3"
                strokeDasharray="88"
                strokeDashoffset={88 - (88 * progressPct) / 100}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.6s ease' }}
              />
            </svg>
          </div>
        )}
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

        {/* LEFT: Reference + Instructions */}
        <div className="lg:col-span-3 space-y-4">

          {/* Reference image */}
          <div className="bg-zinc-900/30 border border-white/[0.06] rounded-3xl p-5 space-y-3 backdrop-blur-md">
            <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Reference Product</h3>
            <div className="aspect-square rounded-2xl overflow-hidden bg-zinc-950 border border-white/10 flex items-center justify-center group relative">
              {task.product_image_url ? (
                <>
                  <img src={task.product_image_url} alt={task.title} loading="lazy" decoding="async" className="w-full h-full object-cover rounded-xl" />
                  <button
                    onClick={() => setLightboxImage(task.product_image_url)}
                    className="absolute inset-0 bg-zinc-950/70 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity text-xs gap-1.5 font-semibold rounded-xl backdrop-blur-sm"
                  >
                    <Search className="h-4 w-4" /> View Full
                  </button>
                </>
              ) : (
                <div className="text-center space-y-2 p-4">
                  <Sparkles className="h-8 w-8 text-zinc-700 mx-auto" />
                  <span className="text-xs text-zinc-600 block">No reference image</span>
                </div>
              )}
            </div>
          </div>

          {/* Instructions */}
          <div className="bg-zinc-900/30 border border-white/[0.06] rounded-3xl p-5 space-y-3 backdrop-blur-md">
            <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Task Instructions</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">{task.description || 'No instructions provided.'}</p>
          </div>

          {/* Submission notes / feedback (always visible if present) */}
          {task.submission_notes && (
            <div className="bg-zinc-900/30 border border-amber-500/10 rounded-3xl p-5 space-y-3 backdrop-blur-md">
              <h3 className="text-[10px] font-bold text-amber-500/80 uppercase tracking-widest">
                {task.status === 'revision_requested' ? 'Revision Feedback' : 'Submission Notes'}
              </h3>
              <blockquote className="border-l-2 border-amber-500/40 pl-3 text-xs text-zinc-300 italic leading-relaxed">
                "{task.submission_notes}"
              </blockquote>
            </div>
          )}
        </div>

        {/* CENTER: AI Studio */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-zinc-900/20 border border-white/[0.06] rounded-3xl p-6 backdrop-blur-md flex flex-col space-y-5">

            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-400" /> AI Studio
              </h3>
              {isAdmin && (
                <span className="text-[10px] text-zinc-500 bg-zinc-900 border border-white/5 rounded-full px-2 py-0.5">
                  Viewing deliverables
                </span>
              )}
            </div>

            {/* ── USER: Preset picker + upload zone ── */}
            {!isAdmin && task.status !== 'accepted' && task.status !== 'submitted' && task.status !== 'pending' && (
              <div className="space-y-4">

                {/* Preset grid */}
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider mb-2">Select Scene Preset</p>

                  {/* Mobile: collapsed selector */}
                  <div className="sm:hidden relative">
                    <button
                      onClick={() => setPresetOpen(p => !p)}
                      className="w-full flex items-center gap-3 bg-zinc-900 border border-white/10 rounded-2xl p-3 text-left"
                    >
                      <div className={`w-7 h-7 rounded-lg ${selectedPreset.bgPreview} shrink-0`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-zinc-100 truncate">{selectedPreset.label}</p>
                        <p className="text-[10px] text-zinc-500 truncate">{selectedPreset.categoryLabel}</p>
                      </div>
                      <ChevronDown className={`h-4 w-4 text-zinc-500 transition-transform ${presetOpen ? 'rotate-180' : ''}`} />
                    </button>
                    <AnimatePresence>
                      {presetOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          className="absolute z-20 top-full left-0 right-0 mt-1 bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
                        >
                          {PRESETS.map(p => (
                            <button
                              key={p.key}
                              onClick={() => { setSelectedPreset(p); setPresetOpen(false) }}
                              className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-zinc-800 transition-colors ${selectedPreset.key === p.key ? 'bg-violet-950/40' : ''}`}
                            >
                              <div className={`w-6 h-6 rounded-md ${p.bgPreview} shrink-0`} />
                              <div>
                                <p className="text-xs font-medium text-zinc-200">{p.label}</p>
                                <p className="text-[10px] text-zinc-500">{p.categoryLabel}</p>
                              </div>
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Desktop: visual card grid */}
                  <div className="hidden sm:grid grid-cols-4 gap-2">
                    {PRESETS.map(preset => {
                      const Icon = preset.icon
                      const isSelected = selectedPreset.key === preset.key
                      const catCount = images.filter(i => i.type === preset.category && i.status === 'completed').length
                      const catReq   = CATEGORY_REQUIREMENTS[preset.category]?.min ?? 0
                      const catFull  = catCount >= catReq
                      return (
                        <motion.button
                          key={preset.key}
                          onClick={() => setSelectedPreset(preset)}
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          className={`
                            relative flex flex-col items-start gap-1.5 p-3 rounded-2xl border text-left transition-all
                            bg-gradient-to-br ${preset.color}
                            ${isSelected
                              ? `${preset.accent} ring-1 ring-inset shadow-lg ${preset.glowColor}`
                              : 'border-white/[0.06] text-zinc-500 hover:border-white/10'}
                          `}
                        >
                          {/* Colour swatch */}
                          <div className={`w-full h-9 rounded-lg ${preset.bgPreview} mb-0.5`} />
                          <div className="flex items-center gap-1 w-full">
                            <Icon className="h-3 w-3 shrink-0" />
                            <span className="text-[10px] font-semibold leading-tight truncate">{preset.label}</span>
                          </div>
                          <span className="text-[8px] leading-tight opacity-60">{preset.categoryLabel}</span>

                          {/* Slot check */}
                          {catFull && (
                            <span className="absolute top-1.5 right-1.5 text-green-400">
                              <CircleCheck className="h-3 w-3" />
                            </span>
                          )}
                          {isSelected && (
                            <motion.span
                              layoutId="preset-ring"
                              className="absolute inset-0 rounded-2xl ring-2 ring-violet-500/60 pointer-events-none"
                            />
                          )}
                        </motion.button>
                      )
                    })}
                  </div>
                </div>

                {/* Active preset prompt chip */}
                <div className="flex items-start gap-2 bg-zinc-950/50 border border-white/5 rounded-xl p-3">
                  <Sparkles className="h-3 w-3 text-violet-400 mt-0.5 shrink-0" />
                  <p className="text-[10px] text-zinc-400 leading-relaxed font-mono">{selectedPreset.prompt}</p>
                </div>

                {/* Drop zone */}
                <div
                  onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  className={`relative rounded-2xl border-2 border-dashed transition-all duration-300 overflow-hidden
                    ${dragOver    ? 'border-violet-400/70 bg-violet-950/30 scale-[1.01]' : ''}
                    ${uploading   ? 'border-violet-500/30 bg-violet-950/20 cursor-not-allowed' : ''}
                    ${!dragOver && !uploading ? 'border-white/10 bg-zinc-950/40 hover:border-violet-500/40 hover:bg-violet-950/10 cursor-pointer' : ''}
                  `}
                >
                  {/* Hidden file input */}
                  {!uploading && (
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileInputChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                  )}

                  <div className="flex flex-col items-center justify-center p-8 gap-3">
                    {uploading ? (
                      <>
                        {/* Laser scan animation */}
                        <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-violet-500/30 bg-zinc-950">
                          {task.product_image_url && (
                            <img src={task.product_image_url} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover opacity-40" />
                          )}
                          {/* scanning laser line */}
                          <motion.div
                            className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-violet-400 to-transparent"
                            animate={{ top: ['5%', '95%', '5%'] }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                          />
                          {/* glow overlay */}
                          <div className="absolute inset-0 bg-violet-500/10 animate-pulse" />
                        </div>
                        {/* Dynamic scan step text */}
                        <AnimatePresence mode="wait">
                          <motion.p
                            key={scanStep}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.35 }}
                            className="text-xs font-mono text-violet-300 text-center"
                          >
                            [{scanStep + 1}/{SCAN_STEPS.length}] {SCAN_STEPS[scanStep]}
                          </motion.p>
                        </AnimatePresence>
                        <div className="flex gap-1">
                          {SCAN_STEPS.map((_, i) => (
                            <div key={i} className={`h-1 w-5 rounded-full transition-colors ${i <= scanStep ? 'bg-violet-400' : 'bg-zinc-800'}`} />
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className={`w-12 h-12 rounded-2xl ${selectedPreset.bgPreview} flex items-center justify-center shadow-lg`}>
                          <Upload className="h-5 w-5 text-white/80" />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-semibold text-zinc-200">
                            <span className="text-violet-400">Click or drag</span> to upload
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            Adding to <span className="text-zinc-300 font-medium">{selectedPreset.label}</span> · {selectedPreset.categoryLabel}
                          </p>
                          <p className="text-[10px] text-zinc-700 mt-1">PNG · JPG · WEBP</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ── GALLERY GRID (all users) ── */}
            {isAdmin ? (
              /* Admin: grouped by category */
              <div className="space-y-5">
                {Object.entries(CATEGORY_REQUIREMENTS).map(([cat, req]) => {
                  const catImages = groupedImages[cat] || []
                  const Icon = CATEGORY_ICONS[cat] || Sparkles
                  return (
                    <div key={cat}>
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="h-3.5 w-3.5 text-zinc-400" />
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{req.label}</span>
                        <span className={`ml-auto text-[10px] font-semibold ${catImages.length >= req.min ? 'text-green-400' : 'text-zinc-600'}`}>
                          {catImages.length}/{req.min}
                        </span>
                      </div>
                      {catImages.length > 0 ? (
                        <div className="grid grid-cols-3 gap-2">
                          {catImages.map(img => (
                            <motion.div
                              key={img.id}
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="group relative aspect-square rounded-xl overflow-hidden border border-white/10 bg-zinc-950"
                            >
                              <img src={img.url} className="w-full h-full object-cover" loading="lazy" decoding="async" alt={req.label} />
                              <button
                                onClick={() => setLightboxImage(img.url)}
                                className="absolute inset-0 bg-zinc-950/70 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10px] gap-1 transition-opacity"
                              >
                                <Search className="h-4 w-4" />
                              </button>
                            </motion.div>
                          ))}
                        </div>
                      ) : (
                        <div className="h-16 rounded-xl border border-dashed border-white/5 flex items-center justify-center text-[10px] text-zinc-700">
                          No images submitted yet
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              /* User: flat grid with delete */
              <>
                {images.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <AnimatePresence>
                      {images.map(image => (
                        <motion.div
                          key={image.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className="group relative aspect-square rounded-xl overflow-hidden border border-white/10 bg-zinc-950"
                        >
                          {image.status === 'processing' ? (
                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-950">
                              <LoaderCircle className="h-5 w-5 text-cyan-400 animate-spin" />
                              <span className="text-[10px] text-zinc-400">Rendering…</span>
                            </div>
                          ) : (
                            <>
                              <img src={image.url} className="w-full h-full object-cover" loading="lazy" decoding="async" alt="Output" />
                              {/* Category badge */}
                              <span className="absolute top-1.5 left-1.5 text-[8px] bg-zinc-950/80 border border-white/10 rounded-full px-1.5 py-0.5 text-zinc-300 capitalize">
                                {image.type.replace(/_/g, ' ')}
                              </span>
                              {/* Hover overlay */}
                              <div className="absolute inset-0 bg-zinc-950/80 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-2 transition-opacity p-3">
                                <button
                                  onClick={() => setLightboxImage(image.url)}
                                  className="w-full py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] text-white flex items-center justify-center gap-1 transition-colors"
                                >
                                  <Eye className="h-3 w-3" /> View
                                </button>
                                {(task.status === 'in_progress' || task.status === 'revision_requested' || task.status === 'assigned' || task.status === 'broadcast') && (
                                  <button
                                    onClick={() => handleDeleteImage(image.id)}
                                    className="w-full py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600 text-[10px] text-red-400 hover:text-white flex items-center justify-center gap-1 transition-colors"
                                  >
                                    <Trash2 className="h-3 w-3" /> Remove
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center py-12 text-center space-y-2">
                    <Sparkles className="h-8 w-8 text-zinc-700" />
                    <p className="text-sm text-zinc-600">No outputs yet</p>
                    <p className="text-[11px] text-zinc-700">Select a preset above and upload your first image</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* RIGHT: Workspace Status + Actions */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-zinc-900/30 border border-white/[0.06] rounded-3xl p-5 space-y-5 backdrop-blur-md sticky top-6">
            <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-white/5 pb-3">
              Workspace Status
            </h3>

            {/* USER progress tracker */}
            {!isAdmin && (
              <div className="space-y-4">
                {/* Per-category slots with glow */}
                <div className="space-y-2">
                  {Object.entries(CATEGORY_REQUIREMENTS).map(([key, val]) => {
                    const count = images.filter(i => i.type === key && i.status === 'completed').length
                    const isMet = count >= val.min
                    const Icon = CATEGORY_ICONS[key] || Sparkles
                    return (
                      <div key={key} className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-all ${
                        isMet
                          ? 'border-green-500/20 bg-green-500/5 shadow-[0_0_12px_rgba(34,197,94,0.08)]'
                          : 'border-white/[0.04] bg-zinc-950/30'
                      }`}>
                        <div className={`h-6 w-6 rounded-lg flex items-center justify-center shrink-0 ${isMet ? 'bg-green-500/20' : 'bg-zinc-800'}`}>
                          {isMet
                            ? <CircleCheck className="h-3.5 w-3.5 text-green-400" />
                            : <Icon className="h-3.5 w-3.5 text-zinc-500" />
                          }
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-[10px] font-semibold truncate ${isMet ? 'text-green-300' : 'text-zinc-400'}`}>{val.label}</p>
                          {/* Mini progress bar */}
                          <div className="mt-0.5 h-1 bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${isMet ? 'bg-green-500' : 'bg-violet-500'}`}
                              style={{ width: `${Math.min(100, (count / val.min) * 100)}%` }}
                            />
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold shrink-0 ${isMet ? 'text-green-400' : 'text-zinc-500'}`}>
                          {count}/{val.min}
                        </span>
                      </div>
                    )
                  })}
                </div>

                {/* Total count */}
                <div className="flex items-center justify-between text-xs px-1">
                  <span className="text-zinc-500">Total deliverables</span>
                  <span className={`font-bold ${allMet ? 'text-green-400' : 'text-violet-400'}`}>{totalCompleted} / 8</span>
                </div>

                {/* Submit button */}
                {(task.status === 'assigned' || task.status === 'in_progress' || task.status === 'revision_requested') && (
                  <motion.div whileHover={allMet ? { scale: 1.02 } : {}} whileTap={allMet ? { scale: 0.98 } : {}}>
                    <Button
                      onClick={() => setSubmitDialogOpen(true)}
                      disabled={!allMet || totalCompleted < 8 || actionLoading}
                      className={`w-full rounded-xl text-xs py-2.5 shadow-lg font-semibold transition-all ${
                        allMet && totalCompleted >= 8
                          ? 'bg-green-600 hover:bg-green-500 text-white shadow-green-500/20'
                          : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      {actionLoading
                        ? <LoaderCircle className="h-4 w-4 animate-spin" />
                        : <><Send className="h-4 w-4 mr-2" /> Submit for Review</>
                      }
                    </Button>
                  </motion.div>
                )}

                {(!allMet || totalCompleted < 8) && task.status !== 'accepted' && task.status !== 'submitted' && (
                  <p className="text-[10px] text-zinc-600 text-center leading-relaxed">
                    Complete all 8 required variants to unlock submission.
                  </p>
                )}

                {task.status === 'submitted' && (
                  <div className="text-center py-2">
                    <p className="text-xs text-amber-400 font-semibold">Awaiting admin review…</p>
                    <p className="text-[10px] text-zinc-600 mt-0.5">You'll be notified by email.</p>
                  </div>
                )}

                {task.status === 'accepted' && (
                  <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-xl p-3">
                    <CircleCheck className="h-4 w-4 text-green-400 shrink-0" />
                    <p className="text-xs text-green-300 font-semibold">Task approved & locked!</p>
                  </div>
                )}
              </div>
            )}

            {/* ADMIN controls */}
            {isAdmin && (
              <div className="space-y-3">
                {task.status === 'submitted' && (
                  <>
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-[10px] text-amber-300 text-center">
                      Submission ready for review
                    </div>
                    <Button
                      onClick={handleAcceptWorkspace}
                      disabled={actionLoading}
                      className="w-full bg-green-600 hover:bg-green-500 text-white rounded-xl text-xs py-2.5 font-semibold"
                    >
                      {actionLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <><CircleCheck className="h-4 w-4 mr-2" /> Approve & Accept</>}
                    </Button>
                    <Button
                      onClick={() => setRevisionDialogOpen(true)}
                      disabled={actionLoading}
                      variant="outline"
                      className="w-full border-red-500/20 text-red-400 hover:bg-red-500/10 rounded-xl text-xs py-2.5"
                    >
                      <TriangleAlert className="h-4 w-4 mr-2" /> Request Revision
                    </Button>
                  </>
                )}
                {task.status === 'accepted' && (
                  <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-xl p-3">
                    <CircleCheck className="h-4 w-4 text-green-400 shrink-0" />
                    <p className="text-xs text-green-300 font-semibold">Approved and locked</p>
                  </div>
                )}
                {task.status === 'revision_requested' && (
                  <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                    <TriangleAlert className="h-4 w-4 text-amber-400 shrink-0" />
                    <p className="text-xs text-amber-300 font-semibold">Revision requested — awaiting edits</p>
                  </div>
                )}
                {(task.status === 'pending' || task.status === 'assigned' || task.status === 'in_progress') && (
                  <p className="text-[10px] text-zinc-600 text-center">Waiting on user generation…</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── LIGHTBOX ── */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-6 cursor-zoom-out"
          >
            <motion.img
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              src={lightboxImage}
              alt="Fullscreen preview"
              className="max-w-4xl max-h-[85vh] object-contain rounded-2xl border border-white/10 shadow-2xl"
              onClick={e => e.stopPropagation()}
            />
            <button
              onClick={() => setLightboxImage(null)}
              className="absolute top-5 right-5 h-9 w-9 bg-zinc-900 border border-white/10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── DIALOGS ── */}
      <Dialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <DialogContent className="sm:max-w-md bg-zinc-900 border-white/10 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-zinc-50 flex items-center gap-2">
              <Send className="h-4 w-4 text-green-400" /> Submit Deliverables
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-zinc-400">Add any notes or comments for the admin reviewer below (optional).</p>
          <Textarea
            placeholder="e.g. All 8 variants complete. Used Carrara Marble and Velvet presets for themes."
            value={submitNotes}
            onChange={e => setSubmitNotes(e.target.value)}
            rows={4}
            className="bg-zinc-950 border border-white/10 rounded-xl text-xs text-zinc-100 resize-none"
          />
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setSubmitDialogOpen(false)} className="text-zinc-400 text-xs">Cancel</Button>
            <Button
              onClick={handleSubmitWorkspace}
              disabled={actionLoading}
              className="bg-green-600 hover:bg-green-500 text-white text-xs font-semibold"
            >
              {actionLoading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : 'Submit for Review'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={revisionDialogOpen} onOpenChange={setRevisionDialogOpen}>
        <DialogContent className="sm:max-w-md bg-zinc-900 border-white/10 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-zinc-50 flex items-center gap-2">
              <TriangleAlert className="h-4 w-4 text-amber-400" /> Request Revision
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-zinc-400">
            Provide specific feedback. The designer will see this in their AI Studio and via email.
          </p>
          <Textarea
            placeholder="e.g. The model wearing angle should be a closer close-up. Please replace image 3 with a tighter macro shot highlighting the diamond facets."
            value={revisionNotes}
            onChange={e => setRevisionNotes(e.target.value)}
            rows={4}
            className="bg-zinc-950 border border-white/10 rounded-xl text-xs text-zinc-100 resize-none"
          />
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setRevisionDialogOpen(false)} className="text-zinc-400 text-xs">Cancel</Button>
            <Button
              onClick={handleRequestRevision}
              disabled={actionLoading || !revisionNotes.trim()}
              className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
            >
              {actionLoading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : 'Send Revision Request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

