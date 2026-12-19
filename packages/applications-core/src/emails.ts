export interface IntakeEmailBrand {
  styledName: string
  styledLegalName: string
  addressShort: string
  websiteDisplay: string
  websiteUrl: string
  colors: Record<string, string>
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

export function intakeConfirmationEmail(
  brand: IntakeEmailBrand,
  input: { applicantName: string; opportunityTitle: string; moduleLabel: string },
): { subject: string; html: string } {
  const C = brand.colors
  const title = oneLine(input.opportunityTitle)
  const label = oneLine(input.moduleLabel)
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
          Thank you for applying for <strong>${escapeHtml(title)}</strong> at ${escapeHtml(brand.styledName)}. Our team has received your submission and will review it carefully.
        </p>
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
    quoteText?: string | null
  },
): { subject: string; html: string } {
  const C = brand.colors
  const title = oneLine(input.opportunityTitle)
  const label = oneLine(input.moduleLabel)
  const name = oneLine(input.applicantName)
  return {
    subject: `[${brand.styledName}] New ${label} application: ${name} - ${title}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px;background:${C['--navy-deep']};color:${C['--off-white']};">
        <div style="border-bottom:2px solid ${C['--orange']};padding-bottom:16px;margin-bottom:24px;">
          <h2 style="margin:0;font-size:20px;color:#ffffff;">New ${escapeHtml(label.toLowerCase())} application</h2>
          <p style="margin:4px 0 0;font-size:12px;color:${C['--grey-mid']};text-transform:uppercase;letter-spacing:0.1em;">${escapeHtml(title)}</p>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
          <tr><td style="padding:8px 0;color:${C['--grey-mid']};font-size:12px;width:120px;">Applicant</td><td style="padding:8px 0;color:${C['--off-white']};font-size:14px;">${escapeHtml(input.applicantName)}</td></tr>
          <tr><td style="padding:8px 0;color:${C['--grey-mid']};font-size:12px;">Email</td><td style="padding:8px 0;color:${C['--orange']};font-size:14px;">${escapeHtml(input.applicantEmail)}</td></tr>
          ${input.quoteText ? `<tr><td style="padding:8px 0;color:${C['--grey-mid']};font-size:12px;">Proposed quote</td><td style="padding:8px 0;color:${C['--off-white']};font-size:14px;">${escapeHtml(input.quoteText)}</td></tr>` : ''}
        </table>
        <a href="${escapeHtml(input.dashboardUrl)}" style="display:inline-block;padding:12px 24px;background:${C['--orange']};color:#ffffff;text-decoration:none;font-size:13px;">Review in dashboard →</a>
      </div>
    `,
  }
}
