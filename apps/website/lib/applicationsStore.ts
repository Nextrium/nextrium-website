import { createServiceClient } from '@nextrium/supabase/server'
import {
  INTAKE_MODULE_KEYS,
  resolveModuleConfig,
  type ApplicationModuleRecord,
  type IntakeModuleKey,
} from '@nextrium/applications-core/modules'
import { isOpportunityOpen, type OpportunityRecord } from '@nextrium/applications-core/opportunity'

const MISSING_TABLE_CODES = new Set(['42P01', 'PGRST205'])

export async function getPublicModules(): Promise<ApplicationModuleRecord[]> {
  const supabase = createServiceClient() as any
  const { data, error } = await supabase
    .from('application_modules')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error) {
    if (!MISSING_TABLE_CODES.has(error.code)) {
      console.warn('[public-apply] getPublicModules failed:', error.message)
    }
    return INTAKE_MODULE_KEYS.map((key) => resolveModuleConfig(key)).filter((m) => m.is_enabled)
  }

  const byKey = new Map<string, any>((data ?? []).map((r: any) => [r.key, r]))
  return INTAKE_MODULE_KEYS
    .map((key) => resolveModuleConfig(key, byKey.get(key)))
    .filter((m) => m.is_enabled)
    .sort((a, b) => a.sort_order - b.sort_order)
}

export async function getPublicModule(key: IntakeModuleKey): Promise<ApplicationModuleRecord | null> {
  const modules = await getPublicModules()
  return modules.find((m) => m.key === key) ?? null
}

/** Lists currently published and open opportunities across enabled modules (or one module). */
export async function getOpenOpportunities(
  filterModule?: IntakeModuleKey,
): Promise<{ modules: ApplicationModuleRecord[]; opportunities: OpportunityRecord[] }> {
  const modules = await getPublicModules()
  const allowedKeys = filterModule
    ? modules.filter((m) => m.key === filterModule).map((m) => m.key)
    : modules.map((m) => m.key)

  if (allowedKeys.length === 0) return { modules, opportunities: [] }

  const supabase = createServiceClient() as any
  const { data, error } = await supabase
    .from('application_opportunities')
    .select('*')
    .eq('is_published', true)
    .in('module_key', allowedKeys)
    .order('published_at', { ascending: false })
    .limit(100)

  if (error) {
    if (!MISSING_TABLE_CODES.has(error.code)) {
      console.warn('[public-apply] getOpenOpportunities failed:', error.message)
    }
    return { modules, opportunities: [] }
  }

  const now = new Date()
  const opportunities = ((data ?? []) as OpportunityRecord[]).filter((opp) => isOpportunityOpen(opp, now))
  return { modules, opportunities }
}

export async function getPublicOpportunity(
  moduleKey: IntakeModuleKey,
  slug: string,
): Promise<{ moduleConfig: ApplicationModuleRecord; opportunity: OpportunityRecord } | null> {
  const moduleConfig = await getPublicModule(moduleKey)
  if (!moduleConfig) return null

  const supabase = createServiceClient() as any
  const { data, error } = await supabase
    .from('application_opportunities')
    .select('*')
    .eq('module_key', moduleKey)
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()

  if (error || !data) return null
  return { moduleConfig, opportunity: data as OpportunityRecord }
}

/** Finds an open opportunity linked to a specific Event or Product slug, if any. */
export async function getLinkedOpportunity(
  entityType: 'event' | 'product',
  entitySlug: string,
): Promise<{ moduleKey: IntakeModuleKey; slug: string; title: string } | null> {
  const modules = await getPublicModules()
  const enabledKeys = new Set(modules.filter((m) => m.accepting_submissions).map((m) => m.key))
  if (enabledKeys.size === 0) return null

  const supabase = createServiceClient() as any
  const { data, error } = await supabase
    .from('application_opportunities')
    .select('module_key, slug, title, is_published, closes_at')
    .eq('linked_entity_type', entityType)
    .eq('linked_entity_slug', entitySlug)
    .eq('is_published', true)
    .order('published_at', { ascending: false })
    .limit(5)

  if (error || !data) return null
  const now = new Date()
  const match = (data as OpportunityRecord[]).find(
    (opp) => enabledKeys.has(opp.module_key) && isOpportunityOpen(opp, now),
  )
  return match ? { moduleKey: match.module_key, slug: match.slug, title: match.title } : null
}
