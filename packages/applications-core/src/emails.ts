export interface IntakeEmailBrand {
  styledName: string
  styledLegalName: string
  addressShort: string
  websiteDisplay: string
  websiteUrl: string
  colors: Record<string, string>
}

export const NOTIFIABLE_DECISION_STATUSES = new Set([
  'shortlisted',
  'awarded',
  'accepted',
  'approved',
  'waitlisted',
  'declined',
  'rejected',
])

export function isNotifiableDecisionStatus(status: string): boolean {
  return NOTIFIABLE_DECISION_STATUSES.has(status)
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;')
}

const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ').trim()

const formatNoteHtml = (note: string) => escapeHtml(note.trim()).replace(/\r?\n/g, '<br>')

export function intakeConfirmationEmail(
  brand: IntakeEmailBrand,
  input: {
    applicantName: string
    opportunityTitle: string
    moduleLabel: string
    replyEmail?: string | null
    teamName?: string | null
    quoteText?: string | null
  },
): { subject: string; html: string } {
  const C = brand.colors
  const title = oneLine(input.opportunityTitle)
  const label = oneLine(input.moduleLabel)
  const teamNote = input.teamName ? ` on behalf of <strong>${escapeHtml(input.teamName)}</strong>` : ''
  const replyLine = input.replyEmail
    ? `If you need to share an update or ask a question, reply directly to <a href="mailto:${escapeHtml(input.replyEmail)}" style="color:${C['--orange']};">${escapeHtml(input.replyEmail)}</a>.`
    : ''

  return {
    subject: `Application received: ${title} | ${brand.styledName}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px;background:${C['--navy-deep']};color:${C['--off-white']};">
        <div style="border-bottom:2px solid ${C['--orange']};padding-bottom:16px;margin-bottom:24px;">
          <h2 style="margin:0;font-size:20px;color:#ffffff;">Application received.</h2>
          <p style="margin:4px 0 0;font-size:12px;color:${C['--grey-mid']};text-transform:uppercase;letter-spacing:0.1em;">${escapeHtml(label)} · ${escapeHtml(title)}</p>
        </div>
        <p style="font-size:15px;color:${C['--off-white']};line-height:1.7;">Hi ${escapeHtml(input.applicantName)},</p>
        <p style="font-size:15px;color:${C['--grey-mid']};line-height:1.7;">
          Thank you for applying for <strong>${escapeHtml(title)}</strong>${teamNote} at ${escapeHtml(brand.styledName)}. Our team has received your submission and will review it carefully.
        </p>
        ${input.quoteText ? `<p style="font-size:14px;color:${C['--off-white']};line-height:1.6;">Proposed quote recorded: <strong>${escapeHtml(input.quoteText)}</strong></p>` : ''}
        ${replyLine ? `<p style="font-size:14px;color:${C['--grey-mid']};line-height:1.7;">${replyLine}</p>` : ''}
        <div style="background:${C['--navy']};padding:18px;border-left:3px solid ${C['--orange']};margin:24px 0;">
          <p style="margin:0;font-size:13px;color:${C['--grey-mid']};line-height:1.7;">
            Explore other open opportunities at <a href="${escapeHtml(brand.websiteUrl)}/apply" style="color:${C['--orange']};">${escapeHtml(brand.websiteDisplay)}/apply</a>
          </p>
        </div>
        <p style="font-size:12px;color:${C['--grey-mid']};">${escapeHtml(brand.styledLegalName)} · ${escapeHtml(brand.addressShort)}</p>
      </div>
    `,
  }
}

export function intakeStaffAlertEmail(
  brand: IntakeEmailBrand,
  input: {
    applicantName: string
    applicantEmail: string
    opportunityTitle: string
    moduleLabel: string
    dashboardUrl: string
    applicantType?: string | null
    teamName?: string | null
    teamSize?: string | null
    quoteText?: string | null
  },
): { subject: string; html: string } {
  const C = brand.colors
  const title = oneLine(input.opportunityTitle)
  const label = oneLine(input.moduleLabel)
  const name = oneLine(input.applicantName)
  const applyingAs = input.applicantType === 'team' ? 'Team / Studio' : input.applicantType === 'individual' ? 'Individual' : null

  return {
    subject: `[${brand.styledName}] New ${label} application: ${name} - ${title}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px;background:${C['--navy-deep']};color:${C['--off-white']};">
        <div style="border-bottom:2px solid ${C['--orange']};padding-bottom:16px;margin-bottom:24px;">
          <h2 style="margin:0;font-size:20px;color:#ffffff;">New ${escapeHtml(label.toLowerCase())} application</h2>
          <p style="margin:4px 0 0;font-size:12px;color:${C['--grey-mid']};text-transform:uppercase;letter-spacing:0.1em;">${escapeHtml(title)}</p>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
          <tr><td style="padding:8px 0;color:${C['--grey-mid']};font-size:12px;width:130px;">Applicant</td><td style="padding:8px 0;color:${C['--off-white']};font-size:14px;">${escapeHtml(input.applicantName)}</td></tr>
          <tr><td style="padding:8px 0;color:${C['--grey-mid']};font-size:12px;">Email</td><td style="padding:8px 0;color:${C['--orange']};font-size:14px;">${escapeHtml(input.applicantEmail)}</td></tr>
          ${applyingAs ? `<tr><td style="padding:8px 0;color:${C['--grey-mid']};font-size:12px;">Applying as</td><td style="padding:8px 0;color:${C['--off-white']};font-size:14px;">${escapeHtml(applyingAs)}</td></tr>` : ''}
          ${input.teamName ? `<tr><td style="padding:8px 0;color:${C['--grey-mid']};font-size:12px;">Team / Studio</td><td style="padding:8px 0;color:${C['--off-white']};font-size:14px;">${escapeHtml(input.teamName)}${input.teamSize ? ` (${escapeHtml(input.teamSize)} members)` : ''}</td></tr>` : ''}
          ${input.quoteText ? `<tr><td style="padding:8px 0;color:${C['--grey-mid']};font-size:12px;">Proposed quote</td><td style="padding:8px 0;color:${C['--off-white']};font-size:14px;">${escapeHtml(input.quoteText)}</td></tr>` : ''}
        </table>
        <a href="${escapeHtml(input.dashboardUrl)}" style="display:inline-block;padding:12px 24px;background:${C['--orange']};color:#ffffff;text-decoration:none;font-size:13px;">Review in dashboard →</a>
      </div>
    `,
  }
}

const DECISION_COPY: Record<string, { heading: string; summary: string }> = {
  shortlisted: {
    heading: 'You have been shortlisted.',
    summary: 'Your submission stood out during review and has moved to our shortlist. We will follow up with next steps shortly.',
  },
  awarded: {
    heading: 'Your proposal has been selected.',
    summary: 'We would like to move forward with you on this contract and will coordinate onboarding and scope sign-off directly.',
  },
  accepted: {
    heading: 'Your application has been accepted.',
    summary: 'Welcome aboard. We have accepted your application and will follow up with onboarding details.',
  },
  approved: {
    heading: 'Your registration is approved.',
    summary: 'Your spot is confirmed. Keep an eye on this thread for event logistics and check-in details.',
  },
  waitlisted: {
    heading: 'You are on the waitlist.',
    summary: 'Current slots are full, so we have placed your submission on our waitlist and will reach out as soon as a spot opens.',
  },
  declined: {
    heading: 'Update on your application.',
    summary: 'Thank you for taking the time to apply. We are unable to move forward with your submission for this call, and we appreciate your interest.',
  },
  rejected: {
    heading: 'Update on your application.',
    summary: 'Thank you for taking the time to apply. We are unable to move forward with your application this time, and we hope to hear from you on future opportunities.',
  },
}

export function intakeDecisionEmail(
  brand: IntakeEmailBrand,
  input: {
    applicantName: string
    opportunityTitle: string
    moduleLabel: string
    status: string
    staffNote?: string | null
    replyEmail?: string | null
  },
): { subject: string; html: string } {
  const C = brand.colors
  const title = oneLine(input.opportunityTitle)
  const label = oneLine(input.moduleLabel)
  const copy = DECISION_COPY[input.status] ?? {
    heading: 'Update on your application.',
    summary: 'Our team has updated the status of your submission.',
  }
  const cleanNote = input.staffNote?.trim() ?? ''

  return {
    subject: `Update on your ${label.toLowerCase()} application: ${title} | ${brand.styledName}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px;background:${C['--navy-deep']};color:${C['--off-white']};">
        <div style="border-bottom:2px solid ${C['--orange']};padding-bottom:16px;margin-bottom:24px;">
          <h2 style="margin:0;font-size:20px;color:#ffffff;">${escapeHtml(copy.heading)}</h2>
          <p style="margin:4px 0 0;font-size:12px;color:${C['--grey-mid']};text-transform:uppercase;letter-spacing:0.1em;">${escapeHtml(label)} · ${escapeHtml(title)}</p>
        </div>
        <p style="font-size:15px;color:${C['--off-white']};line-height:1.7;">Hi ${escapeHtml(input.applicantName)},</p>
        <p style="font-size:15px;color:${C['--grey-mid']};line-height:1.7;">${escapeHtml(copy.summary)}</p>
        ${cleanNote ? `
        <div style="background:${C['--navy']};padding:18px;border-left:3px solid ${C['--orange']};margin:20px 0;">
          <p style="margin:0 0 6px;font-size:11px;color:${C['--grey-mid']};text-transform:uppercase;letter-spacing:0.12em;">Note from the team</p>
          <p style="margin:0;font-size:14px;color:${C['--off-white']};line-height:1.7;">${formatNoteHtml(cleanNote)}</p>
        </div>` : ''}
        ${input.replyEmail ? `<p style="font-size:14px;color:${C['--grey-mid']};line-height:1.7;">Reply directly to <a href="mailto:${escapeHtml(input.replyEmail)}" style="color:${C['--orange']};">${escapeHtml(input.replyEmail)}</a> if you have any questions.</p>` : ''}
        <p style="font-size:12px;color:${C['--grey-mid']};margin-top:24px;">${escapeHtml(brand.styledLegalName)} · ${escapeHtml(brand.addressShort)}</p>
      </div>
    `,
  }
}

export function intakeCapacityReachedEmail(
  brand: IntakeEmailBrand,
  input: {
    opportunityTitle: string
    moduleLabel: string
    capacity: number
    dashboardUrl: string
  },
): { subject: string; html: string } {
  const C = brand.colors
  const title = oneLine(input.opportunityTitle)
  const label = oneLine(input.moduleLabel)
  return {
    subject: `[${brand.styledName}] Capacity reached (${input.capacity}/${input.capacity}): ${title}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px;background:${C['--navy-deep']};color:${C['--off-white']};">
        <div style="border-bottom:2px solid ${C['--orange']};padding-bottom:16px;margin-bottom:24px;">
          <h2 style="margin:0;font-size:20px;color:#ffffff;">Slot limit reached</h2>
          <p style="margin:4px 0 0;font-size:12px;color:${C['--grey-mid']};text-transform:uppercase;letter-spacing:0.1em;">${escapeHtml(label)} · ${escapeHtml(title)}</p>
        </div>
        <p style="font-size:15px;color:${C['--off-white']};line-height:1.7;">
          <strong>${escapeHtml(title)}</strong> has reached its configured limit of <strong>${input.capacity}</strong> active submissions. New public submissions are now automatically paused unless you raise the slot limit or archive entries.
        </p>
        <a href="${escapeHtml(input.dashboardUrl)}" style="display:inline-block;margin-top:12px;padding:12px 24px;background:${C['--orange']};color:#ffffff;text-decoration:none;font-size:13px;">Open submissions inbox →</a>
      </div>
    `,
  }
}
