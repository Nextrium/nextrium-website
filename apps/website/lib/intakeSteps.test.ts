import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildIntakeSteps, validateIntakeStep, type IntakeDraftState } from './intakeSteps'

const EMPTY_STATE: IntakeDraftState = {
  name: '',
  email: '',
  phone: '',
  location: '',
  applicantType: 'individual',
  socialHandle: '',
  teamName: '',
  teamMembers: [{ name: '', handle: '' }],
  answers: {},
  customAnswers: {},
  quoteAmount: '',
  checkedTerms: [],
}

describe('intake stepped modal helpers', () => {
  it('builds only the active steps needed for each opportunity', () => {
    assert.deepEqual(
      buildIntakeSteps('contracts', 0, 0).map((s) => s.id),
      ['about', 'details'],
    )
    assert.deepEqual(
      buildIntakeSteps('contracts', 3, 0).map((s) => s.id),
      ['about', 'details', 'questions'],
    )
    assert.deepEqual(
      buildIntakeSteps('contracts', 3, 2).map((s) => s.id),
      ['about', 'details', 'questions', 'confirm'],
    )
  })

  it('validates individual vs team requirements on step 1 and blocks missing handles', () => {
    const baseCfg = {
      moduleKey: 'contracts' as const,
      teamIntake: true,
      allowQuote: true,
      customQuestions: [],
      termsCount: 1,
    }

    const emptyErrs = validateIntakeStep('about', EMPTY_STATE, baseCfg)
    assert.ok(emptyErrs.name)
    assert.ok(emptyErrs.email)

    const teamMissing = validateIntakeStep(
      'about',
      { ...EMPTY_STATE, name: 'Ada Obi', email: 'ada@studio.dev', applicantType: 'team' },
      baseCfg,
    )
    assert.ok(teamMissing.teamName)
    assert.ok(teamMissing.teamMembers)

    const teamOk = validateIntakeStep(
      'about',
      {
        ...EMPTY_STATE,
        name: 'Ada Obi',
        email: 'ada@studio.dev',
        applicantType: 'team',
        teamName: 'Studio X',
        teamMembers: [{ name: 'Ada Obi', handle: '@ada' }],
      },
      baseCfg,
    )
    assert.deepEqual(teamOk, {})
  })

  it('validates proposal details, custom questions, and required terms per step', () => {
    const cfg = {
      moduleKey: 'contracts' as const,
      teamIntake: true,
      allowQuote: true,
      customQuestions: [
        { id: 'q1', label: 'Escrow readiness', kind: 'select' as const, required: true, options: ['Yes', 'No'] },
      ],
      termsCount: 2,
    }

    const badDetails = validateIntakeStep(
      'details',
      { ...EMPTY_STATE, answers: { specialty: 'UI/UX', portfolio_url: 'javascript:alert(1)', proposal: 'Plan', availability: 'Now' } },
      cfg,
    )
    assert.ok(badDetails.portfolio_url)

    const badQ = validateIntakeStep('questions', EMPTY_STATE, cfg)
    assert.ok(badQ.questions)

    const badTerms = validateIntakeStep('confirm', { ...EMPTY_STATE, checkedTerms: [true, false] }, cfg)
    assert.ok(badTerms.terms)

    const okTerms = validateIntakeStep('confirm', { ...EMPTY_STATE, checkedTerms: [true, true] }, cfg)
    assert.deepEqual(okTerms, {})
  })
})
