import { createServiceClient } from '@nextrium/supabase/server'
import {
  APPLICATION_MODULE_KEYS,
  resolveModuleConfig,
  type ApplicationModuleRecord,
  type IntakeModuleKey,
  type ModuleKey,
} from '@nextrium/applications-core/modules'
import type { OpportunityRecord } from '@nextrium/applications-core/opportunity'
import type { IntakeApplication } from '@nextrium/supabase/database'

const MISSING_TABLE_CODES = new Set(['42P01', 'PGRST205'])

/** Loads all 6 module configs, merging DB overrides over safe code presets. */
export async function loadApplicationModules(): Promise<{
  modules: ApplicationModuleRecord[]
  tableReady: boolean
}> {
  const supabase = createServiceClient() as any
  const { data, error } = await supabase
    .from('application_modules')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error) {
    if (!MISSING_TABLE_CODES.has(error.code)) {
      console.warn('[applications] loadApplicationModules failed:', error.message)
    }
    // Fail closed on any DB error so revoked community-role access is never re-granted by a fallback preset.
    return {
      modules: APPLICATION_MODULE_KEYS.map((key) => ({
        ...resolveModuleConfig(key),
        allowed_roles: ['admin', 'moderator'],
      })),
      tableReady: false,
    }
  }

  const byKey = new Map<string, any>((data ?? []).map((r: any) => [r.key, r]))
  const modules = APPLICATION_MODULE_KEYS
    .map((key) => resolveModuleConfig(key, byKey.get(key)))
    .sort((a, b) => a.sort_order - b.sort_order)
  return { modules, tableReady: true }
}

export async function loadModuleConfig(key: ModuleKey): Promise<ApplicationModuleRecord> {
  const { modules } = await loadApplicationModules()
  return modules.find((m) => m.key === key) ?? resolveModuleConfig(key)
}

export async function loadOpportunitiesByModule(
  moduleKey: IntakeModuleKey,
): Promise<{ rows: OpportunityRecord[]; tableReady: boolean }> {
  const supabase = createServiceClient() as any
  const { data, error } = await supabase
    .from('application_opportunities')
    .select('*')
    .eq('module_key', moduleKey)
    .order('updated_at', { ascending: false })
    .limit(200)

  if (error) {
    if (!MISSING_TABLE_CODES.has(error.code)) {
      console.warn('[applications] loadOpportunitiesByModule failed:', error.message)
    }
    return { rows: [], tableReady: false }
  }
  return { rows: (data ?? []) as OpportunityRecord[], tableReady: true }
}

export async function loadOpportunity(
  moduleKey: IntakeModuleKey,
  slug: string,
): Promise<OpportunityRecord | null> {
  const supabase = createServiceClient() as any
  const { data, error } = await supabase
    .from('application_opportunities')
    .select('*')
    .eq('module_key', moduleKey)
    .eq('slug', slug)
    .maybeSingle()

  if (error || !data) return null
  return data as OpportunityRecord
}

export async function loadIntakeSubmissions(
  moduleKey: IntakeModuleKey,
): Promise<{ rows: IntakeApplication[]; tableReady: boolean }> {
  const supabase = createServiceClient() as any
  const { data, error } = await supabase
    .from('intake_applications')
    .select('*')
    .eq('module_key', moduleKey)
    .order('created_at', { ascending: false })
    .limit(400)

  if (error) {
    if (!MISSING_TABLE_CODES.has(error.code)) {
      console.warn('[applications] loadIntakeSubmissions failed:', error.message)
    }
    return { rows: [], tableReady: false }
  }
  return { rows: (data ?? []) as IntakeApplication[], tableReady: true }
}

export interface IntakeEmailLogEntry {
  id: string
  subject: string
  senderEmail: string
  sentBy: string
  createdAt: string
}

/** Loads recent intake-related email logs grouped by lowercase recipient email. */
export async function loadIntakeEmailHistory(
  recipientEmails: string[],
): Promise<Record<string, IntakeEmailLogEntry[]>> {
  const wanted = new Set(recipientEmails.map((e) => e.trim().toLowerCase()).filter(Boolean))
  if (wanted.size === 0) return {}

  const supabase = createServiceClient() as any
  const { data, error } = await supabase
    .from('email_logs')
    .select('id, subject, recipients, sender_email, sent_by, created_at')
    .in('sent_by', ['intake-receipt', 'intake-decision', 'dashboard'])
    .order('created_at', { ascending: false })
    .limit(200)

  if (error || !Array.isArray(data)) return {}

  const grouped: Record<string, IntakeEmailLogEntry[]> = {}
  for (const row of data) {
    const recips = Array.isArray(row.recipients) ? row.recipients : []
    for (const r of recips) {
      const addr = typeof r?.email === 'string' ? r.email.trim().toLowerCase() : ''
      if (!addr || !wanted.has(addr)) continue
      if (!grouped[addr]) grouped[addr] = []
      if (grouped[addr].length < 8) {
        grouped[addr].push({
          id: String(row.id),
          subject: String(row.subject ?? ''),
          senderEmail: String(row.sender_email ?? ''),
          sentBy: String(row.sent_by ?? ''),
          createdAt: String(row.created_at ?? ''),
        })
      }
    }
  }
  return grouped
}
