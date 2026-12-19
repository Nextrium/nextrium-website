'use server'

import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@nextrium/supabase/server'
import { logActivity } from '@/lib/activityLog'
import { getVerifiedIdentity } from '@/lib/dashboard/getRole'
import { STAFF_ROLES } from '@/lib/dashboard/requireRole'
import { brand } from '@nextrium/brand'
import { intakeDecisionEmail, isNotifiableDecisionStatus } from '@nextrium/applications-core/emails'
import { canRoleAccessModule, isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { sendDirectBrandedEmail } from '@nextrium/email/directSend'
import { loadModuleConfig } from '@/lib/applications/store'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function verifyIntakeCaller(id: string): Promise<
  | { error: string }
  | {
      me: NonNullable<Awaited<ReturnType<typeof getVerifiedIdentity>>>
      supabase: any
      row: {
        id: string
        module_key: string
        opportunity_title: string
        applicant_name: string
        applicant_email: string
        status: string
        archived: boolean
      }
      moduleConfig: Awaited<ReturnType<typeof loadModuleConfig>>
    }
> {
  if (!UUID.test(id)) return { error: 'Submission not found.' }
  const me = await getVerifiedIdentity()
  if (!me || me.role === 'none' || me.role === 'archived') {
    return { error: 'You do not have permission to do this.' }
  }
  const supabase = createServiceClient() as any
  const { data: row } = await supabase
    .from('intake_applications')
    .select('id, module_key, opportunity_title, applicant_name, applicant_email, status, archived')
    .eq('id', id)
    .maybeSingle()
  if (!row || !isIntakeModuleKey(row.module_key)) return { error: 'Submission not found.' }
  const moduleConfig = await loadModuleConfig(row.module_key)
  if (!canRoleAccessModule(me.role, moduleConfig)) {
    return { error: 'You do not have permission to manage this application type.' }
  }
  return { me, supabase, row, moduleConfig }
}

export async function updateIntakeStatus(
  id: string,
  status: string,
  options?: { notifyApplicant?: boolean; note?: string },
): Promise<
  | {
      ok: true
      status: string
      reviewedBy: string | null
      emailSent: boolean
      emailError?: string
      sentSubject?: string
    }
  | { ok: false; error: string }
> {
  const ctx = await verifyIntakeCaller(id)
  if ('error' in ctx) return { ok: false, error: ctx.error }
  if (!ctx.moduleConfig.statuses.some((s) => s.value === status)) {
    return { ok: false, error: 'Invalid status for this application type.' }
  }

  const now = new Date().toISOString()
  await ctx.supabase
    .from('intake_applications')
    .update({ first_reviewed_by: ctx.me.userId, first_reviewed_by_email: ctx.me.email, first_reviewed_at: now })
    .eq('id', id)
    .is('first_reviewed_by', null)

  const { error } = await ctx.supabase
    .from('intake_applications')
    .update({
      status,
      last_reviewed_by: ctx.me.userId,
      last_reviewed_by_email: ctx.me.email,
      last_reviewed_at: now,
      updated_at: now,
    })
    .eq('id', id)
  if (error) {
    console.error('[intake] status update failed:', error.message)
    return { ok: false, error: 'Could not update the status.' }
  }

  let emailSent = false
  let emailError: string | undefined
  let sentSubject: string | undefined

  if (options?.notifyApplicant === true) {
    if (ctx.row.archived) {
      emailError = 'Archived submissions are never emailed.'
    } else if (!isNotifiableDecisionStatus(status)) {
      emailError = 'Only applicant-facing decision stages send update emails.'
    } else {
      const cleanNote =
        typeof options.note === 'string'
          ? options.note.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, 2000)
          : ''
      const emailBrand = {
        styledName: brand.styledName,
        styledLegalName: brand.styledLegalName,
        addressShort: brand.address.short,
        websiteDisplay: brand.urls.websiteDisplay,
        websiteUrl: brand.urls.website,
        colors: brand.colors,
      }
      const mail = intakeDecisionEmail(emailBrand, {
        applicantName: ctx.row.applicant_name,
        opportunityTitle: ctx.row.opportunity_title,
        moduleLabel: ctx.moduleConfig.label,
        status,
        staffNote: cleanNote || null,
        replyEmail: brand.emails.operations,
      })
      const opsSender = { name: brand.teams.operations, email: brand.emails.operations }
      const sendRes = await sendDirectBrandedEmail({
        sender: opsSender,
        to: { name: ctx.row.applicant_name, email: ctx.row.applicant_email },
        replyTo: opsSender,
        subject: mail.subject,
        htmlContent: mail.html,
        logBody: cleanNote
          ? `Stage updated to ${status}. Note: ${cleanNote}`
          : `Stage updated to ${status} for ${ctx.row.opportunity_title}.`,
        sentBy: 'intake-decision',
      })
      emailSent = sendRes.ok
      if (sendRes.ok) {
        sentSubject = mail.subject
      } else {
        emailError = sendRes.error ?? 'Could not send email.'
      }
    }
  }

  logActivity({
    action: emailSent ? 'intake_decision_notified' : 'intake_status_updated',
    targetType: 'intake_application',
    targetId: id,
    details: { moduleKey: ctx.row.module_key, status, emailSent },
    actorId: ctx.me.userId,
    actorEmail: ctx.me.email ?? undefined,
  }).catch(() => {})

  revalidatePath(`/applications/${ctx.row.module_key}`)
  return { ok: true, status, reviewedBy: ctx.me.email, emailSent, emailError, sentSubject }
}

export async function saveIntakeNotes(
  id: string,
  notes: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await verifyIntakeCaller(id)
  if ('error' in ctx) return { ok: false, error: ctx.error }

  const cleanNotes = typeof notes === 'string' ? notes.replace(/\0/g, '').trim().slice(0, 5000) : ''
  const now = new Date().toISOString()
  const { error } = await ctx.supabase
    .from('intake_applications')
    .update({
      internal_notes: cleanNotes || null,
      last_reviewed_by: ctx.me.userId,
      last_reviewed_by_email: ctx.me.email,
      last_reviewed_at: now,
      updated_at: now,
    })
    .eq('id', id)
  if (error) return { ok: false, error: 'Could not save notes.' }
  revalidatePath(`/applications/${ctx.row.module_key}`)
  return { ok: true }
}

export async function setIntakeArchived(
  id: string,
  archived: boolean,
  reason?: string,
): Promise<{ ok: true; archived: boolean } | { ok: false; error: string }> {
  const ctx = await verifyIntakeCaller(id)
  if ('error' in ctx) return { ok: false, error: ctx.error }

  const now = new Date().toISOString()
  const patch = archived
    ? {
        archived: true,
        archived_at: now,
        archived_reason: typeof reason === 'string' ? reason.trim().slice(0, 500) || null : null,
        archived_by: ctx.me.userId,
        archived_by_email: ctx.me.email,
        updated_at: now,
      }
    : {
        archived: false,
        archived_at: null,
        archived_reason: null,
        archived_by: null,
        archived_by_email: null,
        updated_at: now,
      }
  const { error } = await ctx.supabase.from('intake_applications').update(patch).eq('id', id)
  if (error) return { ok: false, error: 'Could not update archive status.' }

  logActivity({
    action: archived ? 'intake_archived' : 'intake_unarchived',
    targetType: 'intake_application',
    targetId: id,
    details: { moduleKey: ctx.row.module_key },
    actorId: ctx.me.userId,
    actorEmail: ctx.me.email ?? undefined,
  }).catch(() => {})

  revalidatePath(`/applications/${ctx.row.module_key}`)
  return { ok: true, archived }
}

export async function deleteIntakeApplication(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await verifyIntakeCaller(id)
  if ('error' in ctx) return { ok: false, error: ctx.error }
  if (!STAFF_ROLES.includes(ctx.me.role)) {
    return { ok: false, error: 'Only admins and moderators can delete submissions.' }
  }
  const { error } = await ctx.supabase.from('intake_applications').delete().eq('id', id)
  if (error) return { ok: false, error: 'Could not delete submission.' }

  logActivity({
    action: 'intake_deleted',
    targetType: 'intake_application',
    targetId: id,
    details: { moduleKey: ctx.row.module_key, name: ctx.row.applicant_name },
    actorId: ctx.me.userId,
    actorEmail: ctx.me.email ?? undefined,
  }).catch(() => {})

  revalidatePath(`/applications/${ctx.row.module_key}`)
  return { ok: true }
}
