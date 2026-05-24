export type Role = 'admin' | 'user'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  role: Role
  created_at: string
}

export type TaskStatus = 'pending' | 'broadcast' | 'assigned' | 'in_progress' | 'submitted' | 'accepted' | 'revision_requested'

export interface Task {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  assigned_to: string | null
  created_by: string | null
  product_image_url: string | null
  deadline: string | null
  submission_notes: string | null
  created_at: string
  updated_at: string
}

export type GeneratedImageType = 'white_background' | 'theme_background' | 'creative_background' | 'model_wearing'
export type GeneratedImageStatus = 'queued' | 'processing' | 'completed' | 'failed'

export interface GeneratedImage {
  id: string
  task_id: string
  type: GeneratedImageType
  url: string
  status: GeneratedImageStatus
  metadata: Record<string, any>
  created_at: string
}

export type NotificationType = 'task_assigned' | 'task_started' | 'task_submitted' | 'task_accepted' | 'task_revision' | 'deadline_warning'

export interface AppNotification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  message: string
  action_url: string | null
  is_read: boolean
  email_sent: boolean
  created_at: string
}

export interface AuditLog {
  id: string
  actor_id: string | null
  entity: string
  action: string
  metadata: Record<string, any>
  created_at: string
}

export type EmailLogStatus = 'pending' | 'sent' | 'failed' | 'delivered'

export interface EmailLog {
  id: string
  notification_id: string | null
  event: string
  status: EmailLogStatus
  provider: string
  error_message: string | null
  attempts: number
  sent_at: string | null
  created_at: string
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Omit<Profile, 'created_at'> & { created_at?: string }
        Update: Partial<Omit<Profile, 'id'>>
      }
      tasks: {
        Row: Task
        Insert: Omit<Task, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string }
        Update: Partial<Omit<Task, 'id'>>
      }
      generated_images: {
        Row: GeneratedImage
        Insert: Omit<GeneratedImage, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<GeneratedImage, 'id'>>
      }
      notifications: {
        Row: AppNotification
        Insert: Omit<AppNotification, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<AppNotification, 'id'>>
      }
      audit_logs: {
        Row: AuditLog
        Insert: Omit<AuditLog, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<AuditLog, 'id'>>
      }
      email_logs: {
        Row: EmailLog
        Insert: Omit<EmailLog, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<EmailLog, 'id'>>
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
