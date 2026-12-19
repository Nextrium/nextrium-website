'use server'

import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@nextrium/supabase/server'
import { logActivity } from '@/lib/activityLog'
import { getVerifiedIdentity } from '@/lib/dashboard/getRole'
import { canRoleAccessModule, isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { parseOpportunityInput } from '@nextrium/applications-core/opportunity'
import { loadModuleConfig } from '@/lib/applications/store'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function saveOpportunity(
  raw: unknown,
  existingId?: string | null,
): Promise<{ ok: true; id: string; slug: string; moduleKey: string } | { ok: false; error: string }> {
  const me = await getVerifiedIdentity()
  if (!me || me.role === 'none' || me.role === 'archived') {
    return { ok: false, error: 'You do not have permission to do this.' }
  }

  const parsed = parseOpportunityInput(raw)
  if ('error' in parsed) return { ok: false, error: parsed.error }
  const data = parsed.data

  const moduleConfig = await loadModuleConfig(data.module_key)
  if (!canRoleAccessModule(me.role, moduleConfig)) {
    return { ok: false, error: 'You do not have permission to manage this application type.' }
  }

  const supabase = createServiceClient() as any
  const now = new Date().toISOString()

  if (existingId) {
    if (!UUID.test(existingId)) return { ok: false, error: 'Listing not found.' }
    const { data: existing } = await supabase
      .from('application_opportunities')
      .select('id, module_key, published_at, is_published, slug')
      .eq('id', existingId)
      .maybeSingle()
    if (!existing) return { ok: false, error: 'Listing not found.' }
    if (!isIntakeModuleKey(existing.module_key) || existing.module_key !== data.module_key) {
      return { ok: false, error: 'Application type cannot be changed after creation.' }
    }

    const wasPublished = existing.is_published === true
    const publishedAt = data.is_published ? (existing.published_at ?? now) : null
    const { error } = await supabase
      .from('application_opportunities')
      .update({ ...data, published_at: publishedAt, updated_at: now })
      .eq('id', existingId)
    if (error) {
      if (error.code === '23505') return { ok: false, error: 'That URL slug is already used for this application type.' }
      console.error('[opportunities] update failed:', error.message)
      return { ok: false, error: 'Could not save this listing.' }
    }

    const actionName = data.is_published
      ? (wasPublished ? 'opportunity_updated' : 'opportunity_published')
      : (wasPublished ? 'opportunity_unpublished' : 'opportunity_updated')
    await logActivity({
      action: actionName,
      targetType: 'opportunity',
      targetId: existingId,
      details: { moduleKey: data.module_key, title: data.title, slug: data.slug, isPublished: data.is_published },
      actorId: me.userId,
      actorEmail: me.email ?? undefined,
    })

    revalidatePath(`/opportunities/${data.module_key}`)
    revalidatePath(`/opportunities/${data.module_key}/${data.slug}`)
    revalidatePath('/apply')
    revalidatePath(`/apply/${data.module_key}`)
    revalidatePath(`/apply/${data.module_key}/${data.slug}`)
    return { ok: true, id: existingId, slug: data.slug, moduleKey: data.module_key }
  }

  const { data: created, error } = await supabase
    .from('application_opportunities')
    .insert({
      ...data,
      published_at: data.is_published ? now : null,
      created_by: me.userId,
      created_at: now,
      updated_at: now,
    })
    .select('id, slug, module_key')
    .single()

  if (error || !created) {
    if (error?.code === '23505') return { ok: false, error: 'That URL slug is already used for this application type.' }
    console.error('[opportunities] create failed:', error?.message)
    return { ok: false, error: 'Could not create this listing.' }
  }

  await logActivity({
    action: data.is_published ? 'opportunity_published' : 'opportunity_created',
    targetType: 'opportunity',
    targetId: created.id,
    details: { moduleKey: data.module_key, title: data.title, slug: data.slug },
    actorId: me.userId,
    actorEmail: me.email ?? undefined,
  })

  revalidatePath(`/opportunities/${data.module_key}`)
  revalidatePath('/apply')
  return { ok: true, id: created.id, slug: created.slug, moduleKey: created.module_key }
}

export async function deleteOpportunity(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await getVerifiedIdentity()
  if (!me || me.role === 'none' || me.role === 'archived') {
    return { ok: false, error: 'You do not have permission to do this.' }
  }
  if (!UUID.test(id)) return { ok: false, error: 'Listing not found.' }

  const supabase = createServiceClient() as any
  const { data: existing } = await supabase
    .from('application_opportunities')
    .select('id, module_key, title')
    .eq('id', id)
    .maybeSingle()
  if (!existing || !isIntakeModuleKey(existing.module_key)) {
    return { ok: false, error: 'Listing not found.' }
  }

  const moduleConfig = await loadModuleConfig(existing.module_key)
  if (!canRoleAccessModule(me.role, moduleConfig)) {
    return { ok: false, error: 'You do not have permission to delete this listing.' }
  }

  const { count } = await supabase
    .from('intake_applications')
    .select('id', { count: 'exact', head: true })
    .eq('opportunity_id', id)
  if ((count ?? 0) > 0) {
    return { ok: false, error: 'This listing already has submissions. Unpublish it instead of deleting it.' }
  }

  const { error } = await supabase.from('application_opportunities').delete().eq('id', id)
  if (error) {
    console.error('[opportunities] delete failed:', error.message)
    return { ok: false, error: 'Could not delete this listing.' }
  }

  await logActivity({
    action: 'opportunity_deleted',
    targetType: 'opportunity',
    targetId: id,
    details: { moduleKey: existing.module_key, title: existing.title },
    actorId: me.userId,
    actorEmail: me.email ?? undefined,
  })

  revalidatePath(`/opportunities/${existing.module_key}`)
  revalidatePath('/apply')
  return { ok: true }
}

/** Toggles a single opportunity published or unpublished without changing module-wide settings. */
export async function setOpportunityPublished(
  id: string,
  isPublished: boolean,
): Promise<{ ok: true; isPublished: boolean } | { ok: false; error: string }> {
  const me = await getVerifiedIdentity()
  if (!me || me.role === 'none' || me.role === 'archived') {
    return { ok: false, error: 'You do not have permission to do this.' }
  }
  if (!UUID.test(id) || typeof isPublished !== 'boolean') {
    return { ok: false, error: 'Listing not found.' }
  }

  const supabase = createServiceClient() as any
  const { data: existing } = await supabase
    .from('application_opportunities')
    .select('id, module_key, slug, title, is_published')
    .eq('id', id)
    .maybeSingle()
  if (!existing || !isIntakeModuleKey(existing.module_key)) {
    return { ok: false, error: 'Listing not found.' }
  }

  const moduleConfig = await loadModuleConfig(existing.module_key)
  if (!canRoleAccessModule(me.role, moduleConfig)) {
    return { ok: false, error: 'You do not have permission to manage this application type.' }
  }

  const now = new Date().toISOString()
  const { error } = await supabase
    .from('application_opportunities')
    .update({
      is_published: isPublished,
      published_at: isPublished ? now : null,
      updated_at: now,
    })
    .eq('id', id)
  if (error) {
    console.error('[opportunities] publish toggle failed:', error.message)
    return { ok: false, error: 'Could not update publish status.' }
  }

  await logActivity({
    action: isPublished ? 'opportunity_published' : 'opportunity_unpublished',
    targetType: 'opportunity',
    targetId: id,
    details: { moduleKey: existing.module_key, title: existing.title, slug: existing.slug, isPublished },
    actorId: me.userId,
    actorEmail: me.email ?? undefined,
  })

  revalidatePath(`/opportunities/${existing.module_key}`)
  revalidatePath(`/opportunities/${existing.module_key}/${existing.slug}`)
  revalidatePath('/apply')
  revalidatePath(`/apply/${existing.module_key}`)
  revalidatePath(`/apply/${existing.module_key}/${existing.slug}`)
  return { ok: true, isPublished }
}
