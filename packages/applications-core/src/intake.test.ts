import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkAttachmentFile, parseIntakeSubmission } from './intake'
import { escapeHtml, intakeConfirmationEmail, intakeStaffAlertEmail } from './emails'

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
  const s = intakeStaffAlertEmail(BRAND, { applicantName: 'Ada', applicantEmail: 'ada@example.com', opportunityTitle: 'Audit', moduleLabel: 'Contract', dashboardUrl: 'https://example.org/dash', quoteText: 'USDT 1,500' })
  assert.ok(s.html.includes('USDT 1,500'))
})
