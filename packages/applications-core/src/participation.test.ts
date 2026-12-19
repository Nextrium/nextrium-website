import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { cleanSocialHandle, formatAnswerValue, isTeamMemberList, parseTeamMembers } from './participation'

describe('participation helpers', () => {
  it('accepts safe social handles and profile links while blocking unsafe schemes and markup', () => {
    assert.deepEqual(cleanSocialHandle('@ada_dev'), { value: '@ada_dev' })
    assert.deepEqual(cleanSocialHandle('https://x.com/ada_dev'), { value: 'https://x.com/ada_dev' })
    assert.deepEqual(cleanSocialHandle('  '), { value: '' })

    assert.ok('error' in cleanSocialHandle('a'))
    assert.ok('error' in cleanSocialHandle('javascript:alert(1)'))
    assert.ok('error' in cleanSocialHandle('data:text/html,<svg>'))
    assert.ok('error' in cleanSocialHandle('<script>alert(1)</script>'))
    assert.ok('error' in cleanSocialHandle('https://localhost/no-dot'))
  })

  it('validates team member rows and rejects partial or unsafe entries', () => {
    const ok = parseTeamMembers(
      [
        { name: 'Ada Obi', handle: '@ada_dev' },
        { name: '', handle: '' },
        { name: 'Chidi Eze', handle: 'https://github.com/chidi' },
      ],
      { required: true },
    )
    assert.ok('members' in ok)
    assert.equal(ok.members.length, 2)
    assert.equal(isTeamMemberList(ok.members), true)

    assert.ok('error' in parseTeamMembers([], { required: true }))
    assert.ok('error' in parseTeamMembers([{ name: 'Ada Obi', handle: '' }], { required: false }))
    assert.ok('error' in parseTeamMembers([{ name: '', handle: '@ada_dev' }], { required: false }))
    assert.ok('error' in parseTeamMembers([{ name: 'Ada Obi', handle: 'javascript:alert(1)' }], { required: true }))
  })

  it('formats plain strings, string lists, and team member lists for display and CSV', () => {
    assert.equal(formatAnswerValue('hello'), 'hello')
    assert.equal(formatAnswerValue(['Design', 'Audits']), 'Design; Audits')
    assert.equal(
      formatAnswerValue([{ name: 'Ada Obi', handle: '@ada_dev' }, { name: 'Chidi', handle: 'https://x.com/chidi' }]),
      'Ada Obi (@ada_dev); Chidi (https://x.com/chidi)',
    )
    assert.equal(formatAnswerValue(null), '')
  })
})
