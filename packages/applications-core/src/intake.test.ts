import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkAttachmentFile, parseIntakeSubmission } from './intake'
import {
  escapeHtml,
  intakeCapacityReachedEmail,
  intakeConfirmationEmail,
  intakeDecisionEmail,
  intakeStaffAlertEmail,
  isNotifiableDecisionStatus,
} from './emails'

const BRAND = {
  styledName: 'SampleOrg',
  styledLegalName: 'SampleOrg Ltd',
  addressShort: 'Lagos',
  websiteDisplay: 'example.org',
  websiteUrl: 'https://example.org',
  colors: { '--navy-deep': '#111111', '--navy': '#222222', '--orange': '#cc5500', '--off-white': '#f0f0f0', '--grey-mid': '#888888' },
}

test('parseIntakeSubmission validates contract answers, custom questions, terms, and quotes', () => {
  const res = parseIntakeSubmission(
    'contracts',
    {
      name: 'Ada Obi',
      email: 'ADA@EXAMPLE.COM',
      answers: {
        specialty: 'Security Audit',
        portfolio_url: 'github.com/ada',
        proposal: 'I will review every contract and deliver tests.',
        availability: 'Next week',
      },
      customAnswers: { q1: 'Audited 3 protocols.' },
      termsAccepted: [true],
      quoteAmount: '1500',
      quoteCurrency: 'USDT',
    },
    {
      customQuestions: [{ id: 'q1', label: 'Past audits', kind: 'short', required: true }],
      termsCount: 1,
      allowQuote: true,
      usdRateLookup: () => 1,
    },
  )
  assert.ok('submission' in res)
  assert.equal(res.submission.applicantEmail, 'ada@example.com')
  assert.equal(res.submission.answers.portfolio_url, 'https://github.com/ada')
  assert.deepEqual(res.submission.quote, { amount: 1500, currency: 'USDT', usdRateAtSubmit: 1 })

  const missingTerm = parseIntakeSubmission('events', {
    name: 'Ada',
    email: 'ada@example.com',
    answers: { attendance_type: 'individual', participation_role: 'builder', goal: 'Build cool tools' },
    termsAccepted: [false],
  }, { termsCount: 1 })
  assert.ok('error' in missingTerm)

  const badUrl = parseIntakeSubmission('contracts', {
    name: 'Ada',
    email: 'ada@example.com',
    answers: { specialty: 'Dev', portfolio_url: 'javascript:alert(1)', proposal: 'Test', availability: 'Now' },
  })
  assert.ok('error' in badUrl)
})

test('parseIntakeSubmission validates individual vs team contracts with required team handles', () => {
  const teamOk = parseIntakeSubmission('contracts', {
    name: 'Ada Obi',
    email: 'ada@studio.dev',
    answers: {
      applicant_type: 'team',
      social_handle: '@ada_lead',
      team_name: 'Naija Chain Studio',
      team_members: [
        { name: 'Ada Obi', handle: '@ada_lead' },
        { name: 'Chidi Eze', handle: 'https://github.com/chidi' },
      ],
      specialty: 'Fullstack & Audits',
      portfolio_url: 'https://studio.dev',
      proposal: 'Two engineers delivering over 6 weeks.',
      availability: 'Immediate',
    },
  })
  assert.ok('submission' in teamOk)
  assert.equal(teamOk.submission.organisation, 'Naija Chain Studio')
  assert.equal(teamOk.submission.answers.applicant_type, 'team')
  assert.equal(teamOk.submission.answers.team_size, '2')

  const missingMembers = parseIntakeSubmission('contracts', {
    name: 'Ada Obi',
    email: 'ada@studio.dev',
    answers: {
      applicant_type: 'team',
      team_name: 'Naija Chain Studio',
      team_members: [],
      specialty: 'Fullstack',
      portfolio_url: 'https://studio.dev',
      proposal: 'Proposal text',
      availability: 'Now',
    },
  })
  assert.ok('error' in missingMembers)

  const missingHandle = parseIntakeSubmission('contracts', {
    name: 'Ada Obi',
    email: 'ada@studio.dev',
    answers: {
      applicant_type: 'team',
      team_name: 'Naija Chain Studio',
      team_members: [{ name: 'Chidi Eze', handle: '' }],
      specialty: 'Fullstack',
      portfolio_url: 'https://studio.dev',
      proposal: 'Proposal text',
      availability: 'Now',
    },
  })
  assert.ok('error' in missingHandle)

  const badType = parseIntakeSubmission('contracts', {
    name: 'Ada Obi',
    email: 'ada@studio.dev',
    answers: {
      applicant_type: 'unknown',
      specialty: 'Fullstack',
      portfolio_url: 'https://studio.dev',
      proposal: 'Proposal text',
      availability: 'Now',
    },
  })
  assert.ok('error' in badType)
})

test('parseIntakeSubmission validates choice lists, checklists, applicant lists, and custom team rosters', () => {
  const customQuestions = [
    { id: 'q_choice', label: 'Track', kind: 'select' as const, required: true, options: ['Builders', 'Design'] },
    { id: 'q_multi', label: 'Skills', kind: 'multiselect' as const, required: true, options: ['TypeScript', 'Rust', 'Design'] },
    { id: 'q_list', label: 'Milestones', kind: 'list' as const, required: true },
    { id: 'q_team', label: 'Co-leads', kind: 'team_members' as const, required: true },
  ]
  const baseProgram = {
    name: 'Tunde Bello',
    email: 'tunde@example.org',
    answers: {
      current_role: 'Student Lead',
      weekly_hours: '8',
      motivation: 'Grow campus builder activity.',
      plan: 'Host monthly workshops.',
    },
  }

  const ok = parseIntakeSubmission(
    'programs',
    {
      ...baseProgram,
      customAnswers: {
        q_choice: 'Builders',
        q_multi: ['TypeScript', 'Design', 'TypeScript'],
        q_list: ['Kickoff workshop', '  ', 'Demo day'],
        q_team: [{ name: 'Seyi Ade', handle: '@seyi_builds' }],
      },
    },
    { customQuestions },
  )
  assert.ok('submission' in ok)
  assert.equal(ok.submission.customAnswers.q_choice, 'Builders')
  assert.deepEqual(ok.submission.customAnswers.q_multi, ['TypeScript', 'Design'])
  assert.deepEqual(ok.submission.customAnswers.q_list, ['Kickoff workshop', 'Demo day'])
  assert.deepEqual(ok.submission.customAnswers.q_team, [{ name: 'Seyi Ade', handle: '@seyi_builds' }])

  const forgedChoice = parseIntakeSubmission(
    'programs',
    {
      ...baseProgram,
      customAnswers: {
        q_choice: 'Injected',
        q_multi: ['TypeScript'],
        q_list: ['Milestone 1'],
        q_team: [{ name: 'Seyi Ade', handle: '@seyi_builds' }],
      },
    },
    { customQuestions },
  )
  assert.ok('error' in forgedChoice)

  const forgedMulti = parseIntakeSubmission(
    'programs',
    {
      ...baseProgram,
      customAnswers: {
        q_choice: 'Builders',
        q_multi: ['TypeScript', 'NotAllowed'],
        q_list: ['Milestone 1'],
        q_team: [{ name: 'Seyi Ade', handle: '@seyi_builds' }],
      },
    },
    { customQuestions },
  )
  assert.ok('error' in forgedMulti)

  const emptyList = parseIntakeSubmission(
    'programs',
    {
      ...baseProgram,
      customAnswers: {
        q_choice: 'Builders',
        q_multi: ['TypeScript'],
        q_list: ['   '],
        q_team: [{ name: 'Seyi Ade', handle: '@seyi_builds' }],
      },
    },
    { customQuestions },
  )
  assert.ok('error' in emptyList)
})

test('checkAttachmentFile verifies magic bytes for PDF, PNG, JPG, WEBP and blocks fake files', () => {
  assert.deepEqual(checkAttachmentFile(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])), { extension: 'pdf', contentType: 'application/pdf' })
  assert.deepEqual(checkAttachmentFile(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), { extension: 'png', contentType: 'image/png' })
  assert.deepEqual(checkAttachmentFile(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), { extension: 'jpg', contentType: 'image/jpeg' })
  assert.deepEqual(checkAttachmentFile(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])), { extension: 'webp', contentType: 'image/webp' })
  assert.ok('error' in checkAttachmentFile(new TextEncoder().encode('<script>alert(1)</script>')))
})

test('email templates escape HTML, placeholders, and CRLF', () => {
  assert.equal(escapeHtml('<b>{{x}}</b>'), '&lt;b&gt;&#123;&#123;x&#125;&#125;&lt;/b&gt;')
  const c = intakeConfirmationEmail(BRAND, { applicantName: '<script>x</script>', opportunityTitle: 'Call\r\nBcc:evil', moduleLabel: 'Contract' })
  assert.ok(!c.subject.includes('\r'))
  assert.ok(!c.html.includes('<script>'))
  const s = intakeStaffAlertEmail(BRAND, {
    applicantName: 'Ada',
    applicantEmail: 'ada@example.com',
    opportunityTitle: 'Audit',
    moduleLabel: 'Contract',
    dashboardUrl: 'https://example.org/dash',
    applicantType: 'team',
    teamName: 'Design Studio',
    teamSize: '3',
    quoteText: 'USDT 1,500',
  })
  assert.ok(s.html.includes('USDT 1,500'))
  assert.ok(s.html.includes('Team / Studio'))
  assert.ok(s.html.includes('Design Studio (3 members)'))
})

test('decision and capacity email helpers guard internal stages and escape staff notes', () => {
  assert.equal(isNotifiableDecisionStatus('awarded'), true)
  assert.equal(isNotifiableDecisionStatus('shortlisted'), true)
  assert.equal(isNotifiableDecisionStatus('waitlisted'), true)
  assert.equal(isNotifiableDecisionStatus('declined'), true)
  assert.equal(isNotifiableDecisionStatus('pending'), false)
  assert.equal(isNotifiableDecisionStatus('scoping'), false)
  assert.equal(isNotifiableDecisionStatus('reviewed'), false)
  assert.equal(isNotifiableDecisionStatus('archived'), false)

  const receipt = intakeConfirmationEmail(BRAND, {
    applicantName: 'Ada',
    opportunityTitle: 'Accordiax UI/UX',
    moduleLabel: 'Contract',
    replyEmail: 'ops@example.org',
    teamName: 'Studio X',
    quoteText: 'NGN 50,000',
  })
  assert.ok(receipt.html.includes('ops@example.org'))
  assert.ok(receipt.html.includes('Studio X'))
  assert.ok(receipt.html.includes('NGN 50,000'))

  const decision = intakeDecisionEmail(BRAND, {
    applicantName: 'Ada',
    opportunityTitle: 'Accordiax UI/UX\r\nBcc:evil',
    moduleLabel: 'Contract',
    status: 'awarded',
    staffNote: 'Line 1\n<script>alert(1)</script>',
    replyEmail: 'ops@example.org',
  })
  assert.ok(!decision.subject.includes('\r'))
  assert.ok(decision.html.includes('Your proposal has been selected.'))
  assert.ok(decision.html.includes('Line 1<br>&lt;script&gt;alert(1)&lt;/script&gt;'))
  assert.ok(!decision.html.includes('<script>'))

  const cap = intakeCapacityReachedEmail(BRAND, {
    opportunityTitle: 'Builder Summit',
    moduleLabel: 'Event',
    capacity: 50,
    dashboardUrl: 'https://example.org/dash/events',
  })
  assert.ok(cap.subject.includes('50/50'))
  assert.ok(cap.html.includes('Builder Summit'))
})
