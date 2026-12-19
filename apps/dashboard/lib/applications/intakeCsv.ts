import { MODULE_PRESETS, type ApplicationModuleRecord, type IntakeModuleKey } from '@nextrium/applications-core/modules'
import { formatAnswerValue, PARTICIPATION_FIELD_LABELS } from '@nextrium/applications-core/participation'
import type { IntakeApplication } from '@nextrium/supabase/database'

const FORMULA_START = /^[=+\-@\t\r]/
const PARTICIPATION_KEYS = ['applicant_type', 'social_handle', 'team_name', 'team_members'] as const

/** Neutralizes spreadsheet formula prefixes and wraps cells safely for RFC-4180 CSV. */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value).replace(/\0/g, '')
  const safe = FORMULA_START.test(raw) ? `'${raw}` : raw
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

export function buildIntakeCsv(rows: IntakeApplication[], moduleConfig: ApplicationModuleRecord): string {
  const moduleKey = moduleConfig.key as IntakeModuleKey
  const fields = MODULE_PRESETS[moduleKey].fields
  const includeTeamCols =
    moduleConfig.features.teamIntake === true ||
    rows.some((r) => {
      const a = (r.answers ?? {}) as Record<string, unknown>
      return PARTICIPATION_KEYS.some((k) => a[k] !== undefined && a[k] !== null && a[k] !== '')
    })

  const customKeys: string[] = []
  const seenCustom = new Set<string>()
  for (const r of rows) {
    const custom = (r.custom_answers ?? {}) as Record<string, unknown>
    for (const k of Object.keys(custom)) {
      if (!seenCustom.has(k)) {
        seenCustom.add(k)
        customKeys.push(k)
      }
    }
  }

  const headers = [
    'Submitted At',
    'Listing',
    'Status',
    'Archived',
    'Applicant Name',
    'Email',
    'Phone',
    'Location',
    'Organisation',
    'Quote',
    ...(includeTeamCols ? PARTICIPATION_KEYS.map((k) => PARTICIPATION_FIELD_LABELS[k]) : []),
    ...fields.map((f) => f.label),
    ...customKeys.map((k) => `Extra: ${k}`),
    'Internal Notes',
  ]

  const lines = [headers.map(escapeCsvCell).join(',')]
  for (const r of rows) {
    const answers = (r.answers ?? {}) as Record<string, unknown>
    const custom = (r.custom_answers ?? {}) as Record<string, unknown>
    const quote = r.quote_amount !== null && r.quote_currency ? `${r.quote_amount} ${r.quote_currency}` : ''
    const cols: unknown[] = [
      r.created_at,
      r.opportunity_title,
      r.status,
      r.archived ? 'Yes' : 'No',
      r.applicant_name,
      r.applicant_email,
      r.phone ?? '',
      r.location ?? '',
      r.organisation ?? '',
      quote,
      ...(includeTeamCols ? PARTICIPATION_KEYS.map((k) => formatAnswerValue(answers[k])) : []),
      ...fields.map((f) => formatAnswerValue(answers[f.key])),
      ...customKeys.map((k) => formatAnswerValue(custom[k])),
      r.internal_notes ?? '',
    ]
    lines.push(cols.map(escapeCsvCell).join(','))
  }
  return lines.join('\r\n')
}
