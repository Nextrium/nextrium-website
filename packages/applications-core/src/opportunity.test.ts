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
})
