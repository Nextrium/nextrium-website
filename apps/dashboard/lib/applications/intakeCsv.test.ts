import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { resolveModuleConfig } from '@nextrium/applications-core/modules'
import type { IntakeApplication } from '@nextrium/supabase/database'
import { buildIntakeCsv, escapeCsvCell } from './intakeCsv'

describe('intakeCsv', () => {
  it('neutralizes spreadsheet formula prefixes and quotes special characters', () => {
    assert.equal(escapeCsvCell('=CMD|calc'), "'=CMD|calc")
    assert.equal(escapeCsvCell('+1234'), "'+1234")
    assert.equal(escapeCsvCell('-2+3'), "'-2+3")
    assert.equal(escapeCsvCell('@SUM(A1:A2)'), "'@SUM(A1:A2)")
    assert.equal(escapeCsvCell('Hello, "world"'), '"Hello, ""world"""')
  })

  it('builds CSV rows with module fields and safe escaping', () => {
    const mod = resolveModuleConfig('contracts')
    const row: IntakeApplication = {
      id: '11111111-1111-4111-8111-111111111111',
      module_key: 'contracts',
      opportunity_id: '22222222-2222-4222-8222-222222222222',
      opportunity_slug: 'audit-rfp',
      opportunity_title: 'Security Audit RFP',
      applicant_name: '=Alice',
      applicant_email: 'alice@example.org',
      phone: '+234800',
      location: 'Lagos, NG',
      organisation: 'Studio A',
      answers: { specialty: 'Audits', proposal: 'Line 1\nLine 2' },
      custom_answers: {},
      attachments: [],
      quote_amount: 2500,
      quote_currency: 'USDC',
      quote_usd_rate: 1,
      status: 'pending',
      internal_notes: 'Looks strong',
      first_reviewed_by: null,
      first_reviewed_by_email: null,
      first_reviewed_at: null,
      last_reviewed_by: null,
      last_reviewed_by_email: null,
      last_reviewed_at: null,
      archived: false,
      archived_at: null,
      archived_reason: null,
      archived_by: null,
      archived_by_email: null,
      created_at: '2026-12-19T10:00:00Z',
      updated_at: '2026-12-19T10:00:00Z',
    }

    const csv = buildIntakeCsv([row], mod)
    const [header, line] = csv.split('\r\n')
    assert.ok(header.includes('Applicant Name'))
    assert.ok(header.includes('Specialty area'))
    assert.ok(csv.includes("'=Alice"))
    assert.ok(csv.includes("'+234800"))
    assert.ok(csv.includes('2500 USDC'))
    assert.ok(line.includes('"Lagos, NG"'))
  })
})
