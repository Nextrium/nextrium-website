import { MODULE_PRESETS, type ApplicationModuleRecord, type IntakeModuleKey } from '@nextrium/applications-core/modules'
import type { IntakeApplication } from '@nextrium/supabase/database'

const FORMULA_START = /^[=+\-@\t\r]/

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
    ...fields.map((f) => f.label),
    'Internal Notes',
  ]

  const lines = [headers.map(escapeCsvCell).join(',')]
  for (const r of rows) {
    const answers = (r.answers ?? {}) as Record<string, unknown>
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
      ...fields.map((f) => answers[f.key] ?? ''),
      r.internal_notes ?? '',
    ]
    lines.push(cols.map(escapeCsvCell).join(','))
  }
  return lines.join('\r\n')
}
