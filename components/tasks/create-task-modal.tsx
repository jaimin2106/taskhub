'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Calendar,
  LoaderCircle,
  Sparkles,
  Upload,
  Link2,
  CircleCheck,
  Radio,
  Users,
  User,
  X,
  Search,
  Image as ImageIcon,
  Clock,
  Mail,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'
import { createTask } from '@/lib/tasks-actions'
import type { Profile } from '@/types/supabase'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

// ─────────────────────────────────────────────
// SCHEMA
// ─────────────────────────────────────────────
const schema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().optional(),
  product_image_url: z.string().optional(),
  assignment_mode: z.enum(['specific_user', 'broadcast']),
  assigned_to: z.string().optional(),
  deadline: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

// ─────────────────────────────────────────────
// SAMPLE IMAGES
// ─────────────────────────────────────────────
const SAMPLE_IMAGES = [
  { name: 'Luxury Fragrance', url: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80&w=400' },
  { name: 'Steel Watch',       url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=400' },
  { name: 'Gold Earrings',     url: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&q=80&w=400' },
  { name: 'Diamond Ring',      url: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&q=80&w=400' },
  { name: 'Pearl Necklace',    url: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&q=80&w=400' },
  { name: 'Leather Handbag',   url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=400' },
]

// ─────────────────────────────────────────────
// PROPS
// ─────────────────────────────────────────────
interface CreateTaskModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  users: Profile[]
  onSuccess: () => void
  actorId: string
}

// ─────────────────────────────────────────────
// EMAIL VALIDATION STATE TYPE
// ─────────────────────────────────────────────
type EmailStatus = 'idle' | 'checking' | 'found' | 'not_found'

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
export function CreateTaskModal({
  open,
  onOpenChange,
  users,
  onSuccess,
  actorId,
}: CreateTaskModalProps) {
  const [loading, setLoading] = useState(false)
  const [uploadLoading, setUploadLoading] = useState(false)
  const [imageInputMode, setImageInputMode] = useState<'sample' | 'upload' | 'url'>('sample')
  const [urlDraft, setUrlDraft] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [emailQuery, setEmailQuery] = useState('')
  const [emailStatus, setEmailStatus] = useState<EmailStatus>('idle')
  const [foundUser, setFoundUser] = useState<Profile | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const emailDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const supabase = createClient()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      product_image_url: SAMPLE_IMAGES[0].url,
      assignment_mode: 'broadcast',
      assigned_to: '',
      deadline: '',
    },
  })

  const selectedImageUrl = watch('product_image_url')
  const assignmentMode   = watch('assignment_mode')
  const assignedTo       = watch('assigned_to')

  // Reset when modal opens
  useEffect(() => {
    if (open) {
      reset({
        title: '',
        description: '',
        product_image_url: SAMPLE_IMAGES[0].url,
        assignment_mode: 'broadcast',
        assigned_to: '',
        deadline: '',
      })
      setUserSearch('')
      setUrlDraft('')
      setImageInputMode('sample')
      setEmailQuery('')
      setEmailStatus('idle')
      setFoundUser(null)
    }
  }, [open, reset])

  // Non-admin users for the list
  const nonAdminUsers = users.filter((u) => u.role !== 'admin')
  const filteredUsers = nonAdminUsers.filter((u) =>
    !userSearch ||
    (u.full_name ?? '').toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  )
  const selectedUser = nonAdminUsers.find((u) => u.id === assignedTo)

  // Email debounce validation
  const handleEmailInput = useCallback((value: string) => {
    setEmailQuery(value)
    setEmailStatus('idle')
    setFoundUser(null)
    setValue('assigned_to', '')

    if (emailDebounceRef.current) clearTimeout(emailDebounceRef.current)
    if (!value.trim()) return

    setEmailStatus('checking')
    emailDebounceRef.current = setTimeout(() => {
      const match = nonAdminUsers.find(
        (u) => u.email.toLowerCase() === value.trim().toLowerCase()
      )
      if (match) {
        setFoundUser(match)
        setValue('assigned_to', match.id)
        setEmailStatus('found')
      } else {
        setEmailStatus('not_found')
      }
    }, 400)
  }, [nonAdminUsers, setValue])

  // File upload handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadLoading(true)
    try {
      const ext = file.name.split('.').pop()
      const path = `uploads/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
      const { error } = await supabase.storage.from('task-references').upload(path, file)
      if (error) throw error
      const { data: { publicUrl } } = supabase.storage.from('task-references').getPublicUrl(path)
      setValue('product_image_url', publicUrl)
      toast.success('Image uploaded!')
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploadLoading(false)
      if (e.target) e.target.value = ''
    }
  }

  // Submit handler
  const onSubmit = async (values: FormValues) => {
    if (values.assignment_mode === 'specific_user' && !values.assigned_to) {
      toast.error('Please select or validate a user to assign the task to.')
      return
    }
    setLoading(true)
    try {
      const payload = {
        title: values.title,
        description: values.description || undefined,
        product_image_url: values.product_image_url || undefined,
        assigned_to: values.assignment_mode === 'specific_user' ? (values.assigned_to || null) : null,
        status: (values.assignment_mode === 'broadcast' ? 'broadcast' : undefined) as any,
        deadline: values.deadline ? new Date(values.deadline).toISOString() : null,
      }
      await createTask(supabase, actorId, payload)
      toast.success(
        values.assignment_mode === 'broadcast'
          ? 'Task broadcast! Emails sent to all creatives successfully.'
          : `Task assigned to ${foundUser?.full_name || foundUser?.email}! Email sent successfully.`
      )
      onSuccess()
      onOpenChange(false)
    } catch (err: any) {
      toast.error(err.message || 'Failed to create task')
    } finally {
      setLoading(false)
    }
  }

  const canSubmit = assignmentMode === 'broadcast'
    ? true
    : (assignmentMode === 'specific_user' && !!assignedTo)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl p-0 bg-zinc-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden">

        {/* ── HEADER ── */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-white/[0.06] flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-violet-400" />
            </div>
            <div>
              <DialogTitle className="text-sm font-bold text-zinc-50 leading-tight">
                Create Task
              </DialogTitle>
              <p className="text-[10px] text-zinc-500 mt-0.5">
                Define requirements and assign to your production team.
              </p>
            </div>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="h-7 w-7 rounded-full flex items-center justify-center text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </DialogHeader>

        {/* ── BODY: 2-COLUMN LAYOUT ── */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_320px] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06] max-h-[80vh] overflow-y-auto sm:overflow-hidden">

            {/* ── LEFT COLUMN: Task Context ── */}
            <div className="p-5 space-y-5 overflow-y-auto">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Task Details</p>

              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  Product / Task Title <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('title')}
                  placeholder="e.g. Premium Fragrance Campaign"
                  className="w-full bg-zinc-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500/60 focus:ring-1 focus:ring-violet-500/20 transition-all"
                />
                {errors.title && (
                  <p className="text-[11px] text-red-400 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />{errors.title.message}
                  </p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  Instructions &amp; Requirements
                </label>
                <Textarea
                  {...register('description')}
                  placeholder="Specify scene requirements, environments, mood boards, or lighting styles..."
                  rows={3}
                  className="bg-zinc-950/60 border-white/10 rounded-xl text-zinc-100 placeholder:text-zinc-600 text-sm resize-none focus:border-violet-500/60 focus:ring-violet-500/20"
                />
              </div>

              {/* Deadline */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Deadline <span className="text-zinc-600 normal-case font-normal">(optional)</span>
                </label>
                <input
                  type="datetime-local"
                  {...register('deadline')}
                  className="w-full bg-zinc-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-zinc-300 focus:outline-none focus:border-violet-500/60 focus:ring-1 focus:ring-violet-500/20 transition-all [color-scheme:dark]"
                />
              </div>

              {/* Product Image */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                  <ImageIcon className="h-3 w-3" /> Reference Image
                </label>
                {/* Mode tabs */}
                <div className="flex gap-1 bg-zinc-950/60 border border-white/[0.06] p-1 rounded-xl">
                  {([['sample', 'Samples', ImageIcon], ['upload', 'Upload', Upload], ['url', 'URL', Link2]] as const).map(([mode, label, Icon]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setImageInputMode(mode)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-semibold transition-all ${
                        imageInputMode === mode
                          ? 'bg-violet-600 text-white shadow-md'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      <Icon className="h-3 w-3" /> {label}
                    </button>
                  ))}
                </div>

                {/* Curated samples grid */}
                {imageInputMode === 'sample' && (
                  <div className="grid grid-cols-3 gap-2">
                    {SAMPLE_IMAGES.map((img) => {
                      const isSelected = selectedImageUrl === img.url
                      return (
                        <motion.button
                          key={img.url}
                          type="button"
                          onClick={() => setValue('product_image_url', img.url)}
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                            isSelected
                              ? 'border-violet-500 shadow-[0_0_16px_rgba(124,58,237,0.4)]'
                              : 'border-transparent hover:border-white/20'
                          }`}
                        >
                          <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-zinc-950/90 to-transparent px-2 py-1.5">
                            <p className="text-[9px] text-zinc-300 font-medium truncate">{img.name}</p>
                          </div>
                          {isSelected && (
                            <div className="absolute top-1.5 right-1.5 h-5 w-5 bg-violet-600 rounded-full flex items-center justify-center">
                              <CircleCheck className="h-3 w-3 text-white" />
                            </div>
                          )}
                        </motion.button>
                      )
                    })}
                  </div>
                )}

                {/* File upload */}
                {imageInputMode === 'upload' && (
                  <div>
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center gap-3 cursor-pointer transition-all ${
                        uploadLoading
                          ? 'border-violet-500/30 bg-violet-950/10'
                          : 'border-white/10 hover:border-violet-500/40 hover:bg-violet-950/10'
                      }`}
                    >
                      {uploadLoading ? (
                        <><LoaderCircle className="h-7 w-7 text-violet-400 animate-spin" /><p className="text-xs text-violet-300 font-semibold">Uploading…</p></>
                      ) : (
                        <><div className="h-10 w-10 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
                          <Upload className="h-5 w-5 text-violet-400" />
                        </div>
                        <p className="text-xs text-zinc-400 text-center">
                          <span className="text-violet-400 font-semibold">Click to upload</span> or drag &amp; drop<br />
                          <span className="text-[10px] text-zinc-600">PNG · JPG · WEBP · up to 10MB</span>
                        </p></>
                      )}
                    </div>
                  </div>
                )}

                {/* URL input */}
                {imageInputMode === 'url' && (
                  <div className="flex gap-2">
                    <input
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      placeholder="https://images.unsplash.com/photo-…"
                      className="flex-1 bg-zinc-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500/60 focus:ring-1 focus:ring-violet-500/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (urlDraft.startsWith('http')) {
                          setValue('product_image_url', urlDraft)
                          toast.success('Image URL set!')
                        } else {
                          toast.error('Please enter a valid URL starting with http')
                        }
                      }}
                      className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold rounded-xl transition-colors"
                    >
                      Use
                    </button>
                  </div>
                )}

                {/* Selected image preview */}
                {selectedImageUrl && (
                  <div className="flex items-center gap-3 bg-zinc-950/40 border border-violet-500/10 rounded-xl p-2.5">
                    <div className="h-10 w-10 rounded-lg overflow-hidden border border-white/10 flex-shrink-0">
                      <img
                        src={selectedImageUrl}
                        alt="Selected"
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                      />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-violet-300">Reference Image Selected</p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">Shown to the designer in AI Studio</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── RIGHT COLUMN: Assignment ── */}
            <div className="p-5 space-y-5 overflow-y-auto bg-zinc-950/20">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Assignment</p>

              {/* Mode toggle cards */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* Global Broadcast */}
                <button
                  type="button"
                  onClick={() => {
                    setValue('assignment_mode', 'broadcast')
                    setValue('assigned_to', '')
                    setEmailQuery('')
                    setEmailStatus('idle')
                    setFoundUser(null)
                  }}
                  className={`relative flex flex-col items-start gap-2 p-3.5 rounded-2xl border-2 text-left transition-all ${
                    assignmentMode === 'broadcast'
                      ? 'border-violet-500 bg-violet-500/10 shadow-[0_0_20px_rgba(124,58,237,0.15)]'
                      : 'border-white/[0.06] bg-zinc-950/40 hover:border-white/10'
                  }`}
                >
                  {assignmentMode === 'broadcast' && (
                    <CircleCheck className="h-3.5 w-3.5 text-violet-400 absolute top-2.5 right-2.5" />
                  )}
                  <div className={`h-7 w-7 rounded-xl flex items-center justify-center ${assignmentMode === 'broadcast' ? 'bg-violet-600' : 'bg-zinc-800'}`}>
                    <Radio className="h-3.5 w-3.5 text-white" />
                  </div>
                  <div>
                    <p className={`text-xs font-bold ${assignmentMode === 'broadcast' ? 'text-violet-300' : 'text-zinc-300'}`}>
                      Global Pool
                    </p>
                    <p className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed">
                      Open to all creatives. First to claim gets it.
                    </p>
                  </div>
                </button>

                {/* Specific user */}
                <button
                  type="button"
                  onClick={() => setValue('assignment_mode', 'specific_user')}
                  className={`relative flex flex-col items-start gap-2 p-3.5 rounded-2xl border-2 text-left transition-all ${
                    assignmentMode === 'specific_user'
                      ? 'border-cyan-500 bg-cyan-500/10 shadow-[0_0_20px_rgba(6,182,212,0.15)]'
                      : 'border-white/[0.06] bg-zinc-950/40 hover:border-white/10'
                  }`}
                >
                  {assignmentMode === 'specific_user' && (
                    <CircleCheck className="h-3.5 w-3.5 text-cyan-400 absolute top-2.5 right-2.5" />
                  )}
                  <div className={`h-7 w-7 rounded-xl flex items-center justify-center ${assignmentMode === 'specific_user' ? 'bg-cyan-600' : 'bg-zinc-800'}`}>
                    <User className="h-3.5 w-3.5 text-white" />
                  </div>
                  <div>
                    <p className={`text-xs font-bold ${assignmentMode === 'specific_user' ? 'text-cyan-300' : 'text-zinc-300'}`}>
                      Assign Direct
                    </p>
                    <p className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed">
                      Pick one creative and notify instantly.
                    </p>
                  </div>
                </button>
              </div>

              {/* ── SPECIFIC USER PICKER ── */}
              <AnimatePresence>
                {assignmentMode === 'specific_user' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3 overflow-hidden"
                  >
                    {/* Email validation input */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                        <Mail className="h-3 w-3" /> Validate by Email
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                        <input
                          value={emailQuery}
                          onChange={(e) => handleEmailInput(e.target.value)}
                          placeholder="creative@studio.com"
                          type="email"
                          className={`w-full pl-9 pr-9 py-2.5 bg-zinc-950/60 border rounded-xl text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-all ${
                            emailStatus === 'found'
                              ? 'border-green-500/50 focus:ring-1 focus:ring-green-500/20'
                              : emailStatus === 'not_found'
                              ? 'border-red-500/50 focus:ring-1 focus:ring-red-500/20'
                              : 'border-white/10 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20'
                          }`}
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          {emailStatus === 'checking' && <LoaderCircle className="h-3.5 w-3.5 text-zinc-500 animate-spin" />}
                          {emailStatus === 'found' && <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />}
                          {emailStatus === 'not_found' && <AlertCircle className="h-3.5 w-3.5 text-red-400" />}
                        </div>
                      </div>

                      {/* Email validation feedback */}
                      <AnimatePresence>
                        {emailStatus === 'found' && foundUser && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="flex items-center gap-2.5 bg-green-500/10 border border-green-500/20 rounded-xl px-3 py-2"
                          >
                            <div className="h-7 w-7 rounded-lg bg-green-600/20 border border-green-500/30 flex items-center justify-center text-[9px] font-bold text-green-300 flex-shrink-0">
                              {foundUser.avatar_url ? (
                                <img src={foundUser.avatar_url} alt="" className="w-full h-full rounded-lg object-cover" />
                              ) : (
                                (foundUser.full_name ?? foundUser.email).slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-green-300 truncate">
                                {foundUser.full_name || foundUser.email.split('@')[0]}
                              </p>
                              <p className="text-[10px] text-green-500 truncate">{foundUser.email}</p>
                            </div>
                            <CheckCircle2 className="h-4 w-4 text-green-400 flex-shrink-0" />
                          </motion.div>
                        )}
                        {emailStatus === 'not_found' && emailQuery && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2"
                          >
                            <AlertCircle className="h-3.5 w-3.5 text-red-400 flex-shrink-0" />
                            <p className="text-[11px] text-red-300">No creative found with this email address.</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Divider */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-white/[0.06]" />
                      <span className="text-[9px] text-zinc-600 font-semibold uppercase tracking-widest">or browse</span>
                      <div className="flex-1 h-px bg-white/[0.06]" />
                    </div>

                    {/* Browse list */}
                    <div className="space-y-1.5">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                        <input
                          value={userSearch}
                          onChange={(e) => setUserSearch(e.target.value)}
                          placeholder="Search by name or email…"
                          className="w-full pl-9 pr-3.5 py-2.5 bg-zinc-950/60 border border-white/10 rounded-xl text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all"
                        />
                      </div>
                      <div className="max-h-[160px] overflow-y-auto space-y-1 pr-0.5 scrollbar-thin">
                        {filteredUsers.length === 0 ? (
                          <div className="text-center py-4">
                            <Users className="h-5 w-5 text-zinc-700 mx-auto mb-1.5" />
                            <p className="text-xs text-zinc-500">
                              {nonAdminUsers.length === 0 ? 'No creatives registered yet.' : 'No users match your search.'}
                            </p>
                          </div>
                        ) : (
                          filteredUsers.map((user) => {
                            const isSelected = assignedTo === user.id
                            const initials = (user.full_name ?? user.email).slice(0, 2).toUpperCase()
                            return (
                              <motion.button
                                key={user.id}
                                type="button"
                                onClick={() => {
                                  setValue('assigned_to', user.id)
                                  setEmailQuery(user.email)
                                  setFoundUser(user)
                                  setEmailStatus('found')
                                }}
                                whileHover={{ scale: 1.01 }}
                                whileTap={{ scale: 0.99 }}
                                className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border transition-all text-left ${
                                  isSelected
                                    ? 'border-cyan-500/50 bg-cyan-500/10'
                                    : 'border-white/[0.04] bg-zinc-950/30 hover:bg-zinc-950/60 hover:border-white/10'
                                }`}
                              >
                                <div className={`h-8 w-8 rounded-xl flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${isSelected ? 'bg-cyan-600 text-white' : 'bg-zinc-800 text-zinc-300'}`}>
                                  {user.avatar_url ? (
                                    <img src={user.avatar_url} alt={initials} className="w-full h-full rounded-xl object-cover" />
                                  ) : initials}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={`text-xs font-semibold truncate ${isSelected ? 'text-cyan-200' : 'text-zinc-200'}`}>
                                    {user.full_name || user.email.split('@')[0]}
                                  </p>
                                  <p className="text-[10px] text-zinc-500 truncate">{user.email}</p>
                                </div>
                                {isSelected && <CircleCheck className="h-4 w-4 text-cyan-400 flex-shrink-0" />}
                              </motion.button>
                            )
                          })
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── BROADCAST SUMMARY ── */}
              {assignmentMode === 'broadcast' && (
                <div className="flex items-start gap-2.5 bg-violet-500/10 border border-violet-500/20 rounded-xl px-3 py-2.5">
                  <Radio className="h-3.5 w-3.5 text-violet-400 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] text-violet-300 font-medium leading-relaxed">
                    Task will be visible to all{' '}
                    <span className="font-bold">{nonAdminUsers.length} creative{nonAdminUsers.length !== 1 ? 's' : ''}</span>
                    . First to claim will be automatically assigned and notified.
                  </p>
                </div>
              )}

              {/* Spacer to push footer to bottom on desktop */}
              <div className="flex-1" />
            </div>
          </div>

          {/* ── FOOTER ── */}
          <div className="px-5 py-4 border-t border-white/[0.06] flex items-center justify-between gap-3 bg-zinc-950/20">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <div className="flex items-center gap-3">
              {assignmentMode === 'specific_user' && !assignedTo && (
                <p className="text-[11px] text-zinc-500 hidden sm:block">
                  Validate or select a creative to continue
                </p>
              )}
              <button
                type="submit"
                disabled={loading || !canSubmit}
                className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-violet-500/20 transition-all"
              >
                {loading ? (
                  <><LoaderCircle className="h-3.5 w-3.5 animate-spin" /> Creating…</>
                ) : (
                  <><Sparkles className="h-3.5 w-3.5" /> Create Task</>
                )}
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
