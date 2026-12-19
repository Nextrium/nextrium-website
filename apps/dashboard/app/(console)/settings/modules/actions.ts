'use server'

import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@nextrium/supabase/server'
import { logActivity } from '@/lib/activityLog'
import { getVerifiedIdentity } from '@/lib/dashboard/getRole'
import { MODULE_PRESETS, isModuleKey, type DashboardStaffRole } from '@nextrium/applications-core/modules'

const COMMUNITY_ELIGIBLE = new Set(['events', 'pilots'])

export async function updateApplicationModule(input: {
  key: string
  isEnabled: boolean
  acceptingSubmissions: boolean
  allowCommunity?: boolean
  teamIntake?: boolean
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await getVerifiedIdentity()
  if (!me || me.role !== 'admin') {
    return { ok: false, error: 'Only admins can change application modules.' }
  }
  if (!isModuleKey(input.key)) return { ok: false, error: 'Invalid module.' }

  const preset = MODULE_PRESETS[input.key]
  const allowedRoles: DashboardStaffRole[] = ['admin', 'moderator']
  if (COMMUNITY_ELIGIBLE.has(input.key) && input.allowCommunity === true) {
    allowedRoles.push('community')
  }

  const nextFeatures = {
    ...preset.features,
    teamIntake: input.key !== 'jobs' && typeof input.teamIntake === 'boolean' ? input.teamIntake : preset.features.teamIntake,
  }

  const supabase = createServiceClient() as any
  const { error } = await supabase
    .from('application_modules')
    .upsert(
      {
        key: input.key,
        label: preset.label,
        plural_label: preset.plural_label,
        description: preset.description,
        sort_order: preset.sort_order,
        is_enabled: input.isEnabled === true,
        accepting_submissions: input.acceptingSubmissions === true,
        allowed_roles: allowedRoles,
        statuses: preset.statuses,
        features: nextFeatures,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' },
    )

  if (error) {
    console.error('[modules] upsert failed:', error.message)
    return { ok: false, error: 'Could not save module settings. Run the additive Applications SQL script first.' }
  }

  logActivity({
    action: 'application_module_updated',
    targetType: 'application_module',
    targetId: input.key,
    details: {
      isEnabled: input.isEnabled,
      acceptingSubmissions: input.acceptingSubmissions,
      allowCommunity: allowedRoles.includes('community'),
      teamIntake: nextFeatures.teamIntake,
    },
    actorId: me.userId,
    actorEmail: me.email ?? undefined,
  }).catch(() => {})

  revalidatePath('/', 'layout')
  revalidatePath('/settings/modules')
  revalidatePath('/applications')
  return { ok: true }
}
