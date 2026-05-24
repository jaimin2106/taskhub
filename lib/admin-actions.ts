'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { Role, Profile } from '@/types/supabase'

export async function updateUserRole(userId: string, newRole: Role) {
  const supabase = await createClient()

  // 1. Verify Authentication
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('Unauthorized: You must be logged in to perform this action.')
  }

  // 2. Verify Admin Role
  const { data: currentProfile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single() as { data: Pick<Profile, 'role'> | null, error: any }

  if (profileError || currentProfile?.role !== 'admin') {
    throw new Error('Forbidden: Only administrators can update user roles.')
  }

  // 3. Prevent Admin from modifying their own role
  if (user.id === userId) {
    throw new Error('Forbidden: You cannot modify your own role.')
  }

  // 4. Update the Target User's Role
  const { error: updateError } = await (supabase as any)
    .from('profiles')
    .update({ role: newRole })
    .eq('id', userId)

  if (updateError) {
    console.error('Error updating user role:', updateError)
    throw new Error(`Failed to update user role: ${updateError.message}`)
  }

  // 5. Log the audit event (assuming an audit_logs table exists as per PRD)
  await (supabase as any).from('audit_logs').insert({
    actor_id: user.id,
    entity: 'profile',
    action: 'role_updated',
    metadata: { target_user_id: userId, new_role: newRole }
  })

  // 6. Revalidate the users page to reflect changes
  revalidatePath('/dashboard/admin/users')
  
  return { success: true }
}
