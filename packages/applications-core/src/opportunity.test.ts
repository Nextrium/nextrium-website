import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { countVisibleBriefChars, parseOpportunityInput } from './opportunity'

describe('opportunity validation', () => {
  it('counts visible characters without regex tag stripping', () => {
    assert.equal(countVisibleBriefChars('<p>   </p>'), 0)
    assert.equal(countVisibleBriefChars('<div><br/></div>'), 0)
    assert.equal(countVisibleBriefChars('<p>Hello <strong>world</strong>!</p>'), 12)
    assert.equal(countVisibleBriefChars('<p><b>Hi</b>   there</p>'), 8)
  })

  it('rejects empty markup briefs and accepts real briefs', () => {
    const base = {
      moduleKey: 'events',
      title: 'Cardano Build Day',
      summary: 'A full-day hands-on workshop in Lagos.',
      isPublished: true,
    }
    const emptyRes = parseOpportunityInput({ ...base, description: '<p><br></p>' })
    assert.ok('error' in emptyRes)

    const validRes = parseOpportunityInput({
      ...base,
      description: '<p>Join builders in Lagos to prototype real tools.</p>',
    })
    assert.ok('data' in validRes)
    assert.equal(validRes.data.slug, 'cardano-build-day')
  })

  it('supports choice lists, checklists, applicant lists, and team roster custom questions', () => {
    const base = {
      moduleKey: 'contracts',
      title: 'Protocol Frontend Sprint',
      summary: 'Build and ship the public dashboard and analytics views.',
      description: '<p>Full technical brief for the six week sprint.</p>',
      isPublished: true,
    }

    const ok = parseOpportunityInput({
      ...base,
      customQuestions: [
        { id: 'q_track', label: 'Primary focus', kind: 'select', required: true, options: ['Frontend', 'Smart Contracts', 'Frontend'] },
        { id: 'q_stack', label: 'Tools used', kind: 'multiselect', required: true, options: 'Next.js\nSupabase\nPlaywright' },
        { id: 'q_links', label: 'Key deliverables', kind: 'list', required: false },
        { id: 'q_roster', label: 'Delivery squad', kind: 'team_members', required: true },
      ],
    })
    assert.ok('data' in ok)
    assert.equal(ok.data.custom_questions.length, 4)
    assert.deepEqual(ok.data.custom_questions[0].options, ['Frontend', 'Smart Contracts'])
    assert.deepEqual(ok.data.custom_questions[1].options, ['Next.js', 'Supabase', 'Playwright'])
    assert.equal(ok.data.custom_questions[2].kind, 'list')
    assert.equal(ok.data.custom_questions[3].kind, 'team_members')

    const tooFew = parseOpportunityInput({
      ...base,
      customQuestions: [{ id: 'q_bad', label: 'Pick one', kind: 'select', required: true, options: ['Only one'] }],
    })
    assert.ok('error' in tooFew)
  })
})
