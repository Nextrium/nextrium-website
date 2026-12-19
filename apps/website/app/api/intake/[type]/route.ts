import { NextResponse } from 'next/server'
import { createServiceClient } from '@nextrium/supabase/server'
import { brand } from '@nextrium/brand'
import { isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { formatMoney } from '@nextrium/applications-core/budget'
import { canAcceptOpportunitySubmission } from '@nextrium/applications-core/opportunity'
import { checkAttachmentFile, parseIntakeSubmission, type AttachmentMeta } from '@nextrium/applications-core/intake'
import { getLiveUsdRates } from '@nextrium/applications-core/liveRates'
import {
  intakeCapacityReachedEmail,
  intakeConfirmationEmail,
  intakeStaffAlertEmail,
} from '@nextrium/applications-core/emails'
import { sendDirectBrandedEmail } from '@nextrium/email/directSend'
import { checkRateLimit, cleanText, getClientIp } from '@/lib/intakeGuard'
import { getPublicOpportunity } from '@/lib/applicationsStore'

interface Params {
  params: Promise<{ type: string }>
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { type } = await params
    if (!isIntakeModuleKey(type)) {
      return NextResponse.json({ error: 'Unknown application type.' }, { status: 404 })
    }

    const rate = checkRateLimit(`intake:${type}:${getClientIp(request)}`, 10, 10 * 60_000)
    if (!rate.ok) {
      return NextResponse.json(
        { error: 'Too many submissions. Please wait a few minutes and try again.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
      )
    }

    const contentType = request.headers.get('content-type') ?? ''
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json({ error: 'Invalid form submission.' }, { status: 400 })
    }

    const formData = await request.formData()
    const oppSlug = cleanText(formData.get('opportunity_slug'))
    if (!oppSlug) {
      return NextResponse.json({ error: 'Listing reference is missing.' }, { status: 400 })
    }

    const loaded = await getPublicOpportunity(type, oppSlug)
    if (!loaded) {
      return NextResponse.json(
        { error: 'This listing is currently unavailable and is not accepting applications.' },
        { status: 404 },
      )
    }
    const { moduleConfig, opportunity } = loaded
    const availability = canAcceptOpportunitySubmission(moduleConfig, opportunity)
    if (!availability.allowed) {
      return NextResponse.json({ error: 'This listing is no longer accepting applications.' }, { status: 410 })
    }

    let answersObj: Record<string, unknown> = {}
    let customObj: Record<string, unknown> = {}
    let termsAccepted: unknown[] = []
    try {
      const a = formData.get('answers_json')
      const c = formData.get('custom_answers_json')
      const t = formData.get('terms_accepted_json')
      if (typeof a === 'string' && a) answersObj = JSON.parse(a)
      if (typeof c === 'string' && c) customObj = JSON.parse(c)
      if (typeof t === 'string' && t) termsAccepted = JSON.parse(t)
    } catch {
      return NextResponse.json({ error: 'Could not read form answers.' }, { status: 400 })
    }

    const allowQuote = opportunity.budget_json?.allowApplicantQuote === true
    const ratesPayload = allowQuote ? await getLiveUsdRates() : null

    const parsed = parseIntakeSubmission(
      type,
      {
        name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        location: formData.get('location'),
        answers: answersObj,
        customAnswers: customObj,
        termsAccepted,
        quoteAmount: formData.get('quote_amount'),
        quoteCurrency: formData.get('quote_currency'),
      },
      {
        customQuestions: opportunity.custom_questions ?? [],
        termsCount: (opportunity.terms_points ?? []).length,
        allowQuote,
        teamIntake: moduleConfig.features.teamIntake,
        usdRateLookup: (currency) => ratesPayload?.rates?.[currency] ?? null,
      },
    )
    if ('error' in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 })
    }
    const sub = parsed.submission

    const file = formData.get('attachment')
    let fileBytes: Buffer | null = null
    let checkedFile: { extension: string; contentType: string; name: string } | null = null
    if (moduleConfig.features.uploads && file instanceof File && file.size > 0) {
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json({ error: 'Supporting file must be 10 MB or smaller.' }, { status: 400 })
      }
      fileBytes = Buffer.from(await file.arrayBuffer())
      const checked = checkAttachmentFile(fileBytes)
      if ('error' in checked) return NextResponse.json({ error: checked.error }, { status: 400 })
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || `attachment.${checked.extension}`
      checkedFile = { ...checked, name: safeName }
    }

    const supabase = createServiceClient() as any

    let activeCountBeforeInsert = 0
    if (moduleConfig.features.capacityLimit && opportunity.capacity) {
      const { count } = await supabase
        .from('intake_applications')
        .select('id', { count: 'exact', head: true })
        .eq('opportunity_id', opportunity.id)
        .eq('archived', false)
      activeCountBeforeInsert = count ?? 0
      if (activeCountBeforeInsert >= opportunity.capacity) {
        return NextResponse.json({ error: 'All slots for this listing are currently filled.' }, { status: 410 })
      }
    }

    if (moduleConfig.features.duplicateGuard) {
      const { data: dup } = await supabase
        .from('intake_applications')
        .select('id')
        .eq('opportunity_id', opportunity.id)
        .eq('applicant_email', sub.applicantEmail)
        .eq('archived', false)
        .limit(1)
        .maybeSingle()
      if (dup) {
        return NextResponse.json({ error: 'You have already submitted an application for this listing.' }, { status: 409 })
      }
    }

    const attachments: AttachmentMeta[] = []
    if (fileBytes && checkedFile) {
      const path = `intake/${type}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${checkedFile.extension}`
      const { error: upErr } = await supabase.storage
        .from('documents')
        .upload(path, fileBytes, { contentType: checkedFile.contentType, upsert: false })
      if (upErr) {
        console.error('[intake] storage upload failed:', upErr.message)
        return NextResponse.json({ error: 'Could not save your uploaded file. Please try again.' }, { status: 500 })
      }
      attachments.push({ name: checkedFile.name, path, size: fileBytes.length, contentType: checkedFile.contentType })
    }

    const defaultStatus = moduleConfig.statuses[0]?.value ?? 'pending'
    const { error: insertError } = await supabase.from('intake_applications').insert({
      module_key: type,
      opportunity_id: opportunity.id,
      opportunity_slug: opportunity.slug,
      opportunity_title: opportunity.title,
      applicant_name: sub.applicantName,
      applicant_email: sub.applicantEmail,
      phone: sub.phone,
      location: sub.location,
      organisation: sub.organisation,
      answers: sub.answers,
      custom_answers: sub.customAnswers,
      attachments,
      quote_amount: sub.quote?.amount ?? null,
      quote_currency: sub.quote?.currency ?? null,
      quote_usd_rate: sub.quote?.usdRateAtSubmit ?? null,
      status: defaultStatus,
    })
    if (insertError) throw new Error(insertError.message)

    // Best-effort emails so a temporary email outage never fails a saved application.
    try {
      const emailBrand = {
        styledName: brand.styledName,
        styledLegalName: brand.styledLegalName,
        addressShort: brand.address.short,
        websiteDisplay: brand.urls.websiteDisplay,
        websiteUrl: brand.urls.website,
        colors: brand.colors,
      }
      const opsSender = { name: brand.teams.operations, email: brand.emails.operations }
      const dashboardUrl = `${brand.urls.dashboard}/applications/${type}?opportunity=${encodeURIComponent(opportunity.slug)}`
      const quoteText = sub.quote ? formatMoney(sub.quote.amount, sub.quote.currency) : null
      const applicantType = typeof sub.answers.applicant_type === 'string' ? sub.answers.applicant_type : null
      const teamName = typeof sub.answers.team_name === 'string' ? sub.answers.team_name : null
      const teamSize = typeof sub.answers.team_size === 'string' ? sub.answers.team_size : null

      const staffMail = intakeStaffAlertEmail(emailBrand, {
        applicantName: sub.applicantName,
        applicantEmail: sub.applicantEmail,
        opportunityTitle: opportunity.title,
        moduleLabel: moduleConfig.label,
        dashboardUrl,
        applicantType,
        teamName,
        teamSize,
        quoteText,
      })
      await sendDirectBrandedEmail({
        sender: opsSender,
        to: opsSender,
        replyTo: { email: sub.applicantEmail, name: sub.applicantName },
        subject: staffMail.subject,
        htmlContent: staffMail.html,
        logBody: `New ${moduleConfig.label} submission from ${sub.applicantName} (${sub.applicantEmail}) for ${opportunity.title}.`,
        sentBy: 'intake-alert',
      })

      if (moduleConfig.features.autoReply) {
        const reply = intakeConfirmationEmail(emailBrand, {
          applicantName: sub.applicantName,
          opportunityTitle: opportunity.title,
          moduleLabel: moduleConfig.label,
          replyEmail: brand.emails.operations,
          teamName,
          quoteText,
        })
        await sendDirectBrandedEmail({
          sender: opsSender,
          to: { email: sub.applicantEmail, name: sub.applicantName },
          replyTo: opsSender,
          subject: reply.subject,
          htmlContent: reply.html,
          logBody: `Confirmation receipt sent for ${opportunity.title}.`,
          sentBy: 'intake-receipt',
        })
      }

      if (
        moduleConfig.features.capacityLimit &&
        opportunity.capacity &&
        activeCountBeforeInsert + 1 === opportunity.capacity
      ) {
        const capMail = intakeCapacityReachedEmail(emailBrand, {
          opportunityTitle: opportunity.title,
          moduleLabel: moduleConfig.label,
          capacity: opportunity.capacity,
          dashboardUrl,
        })
        await sendDirectBrandedEmail({
          sender: opsSender,
          to: opsSender,
          subject: capMail.subject,
          htmlContent: capMail.html,
          logBody: `Slot limit (${opportunity.capacity}) reached for ${opportunity.title}.`,
          sentBy: 'intake-capacity',
        })
      }
    } catch (emailErr) {
      console.error('[intake] email notification failed:', emailErr)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[intake] POST failed:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
