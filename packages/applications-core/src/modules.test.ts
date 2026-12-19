import { test } from 'node:test'
import assert from 'node:assert/strict'
import { APPLICATION_MODULE_KEYS, MODULE_PRESETS, canRoleAccessModule, isIntakeModuleKey, isModuleKey, resolveModuleConfig } from './modules'
import { isOpportunityOpen, parseOpportunityInput, slugifyOpportunity } from './opportunity'

test('module keys cover all 6 non-overlapping types with jobs separate from intake keys', () => {
  assert.deepEqual([...APPLICATION_MODULE_KEYS], ['jobs', 'events', 'contracts', 'programs', 'partnerships', 'pilots'])
  assert.equal(isModuleKey('jobs'), true)
  assert.equal(isIntakeModuleKey('jobs'), false)
  assert.equal(isIntakeModuleKey('contracts'), true)
  assert.equal(isIntakeModuleKey('__proto__'), false)
  assert.equal(MODULE_PRESETS.jobs.publicListingPath, '/careers')
})

test('resolveModuleConfig merges DB flags safely and enforces role checks', () => {
  const cfg = resolveModuleConfig('events', { is_enabled: false, accepting_submissions: false, allowed_roles: ['community'] })
  assert.equal(cfg.is_enabled, false)
  assert.equal(cfg.accepting_submissions, false)
  assert.equal(canRoleAccessModule('admin', cfg), true)
  assert.equal(canRoleAccessModule('community', cfg), true)
  assert.equal(canRoleAccessModule('member', cfg), false)
  assert.equal(canRoleAccessModule(null, cfg), false)
})

test('parseOpportunityInput validates slug, summary, brief, budget, capacity, and custom questions', () => {
  assert.equal(slugifyOpportunity(' Lagos Hackathon 2026! '), 'lagos-hackathon-2026')
  const ok = parseOpportunityInput({
    moduleKey: 'contracts',
    title: 'Smart Contract Auditor',
    slug: 'smart-contract-auditor',
    summary: 'Audit our upcoming trust-layer contract before testnet.',
    description: '<p>Full security review and report covering edge cases and invariants.</p>',
    expectedOutcomes: 'Signed audit report\nFix verification pass\n',
    budget: { mode: 'range', currency: 'USDT', amountMin: 1500, amountMax: 3000, allowApplicantQuote: true },
    customQuestions: [{ id: 'q1', label: 'Past audits?', kind: 'long', required: true }],
    capacity: 2,
    isPublished: true,
  })
  assert.ok('data' in ok)
  assert.deepEqual(ok.data.expected_outcomes, ['Signed audit report', 'Fix verification pass'])
  assert.equal(ok.data.budget_json.currency, 'USDT')
  assert.equal(ok.data.custom_questions.length, 1)

  const reserved = parseOpportunityInput({ moduleKey: 'events', title: 'New', slug: 'new', summary: 'Valid summary text', description: '<p>Valid brief text here.</p>' })
  assert.ok('error' in reserved)
  const badCap = parseOpportunityInput({ moduleKey: 'events', title: 'Summit', summary: 'Valid summary text', description: '<p>Valid brief text here.</p>', capacity: 0 })
  assert.ok('error' in badCap)
})

test('isOpportunityOpen respects published state and closing date', () => {
  const now = new Date('2026-12-20T12:00:00Z')
  assert.equal(isOpportunityOpen({ is_published: false, closes_at: null }, now), false)
  assert.equal(isOpportunityOpen({ is_published: true, closes_at: null }, now), true)
  assert.equal(isOpportunityOpen({ is_published: true, closes_at: '2026-12-21T00:00:00Z' }, now), true)
  assert.equal(isOpportunityOpen({ is_published: true, closes_at: '2026-12-19T00:00:00Z' }, now), false)
})
