import { NextResponse } from 'next/server'
import { createServiceClient } from '@nextrium/supabase/server'
import { normalizeUrl } from '@nextrium/utils/normalizeUrl'
import { brand } from '@nextrium/brand'
import { checkCvFile, type CheckedCv } from '@/lib/cvFile'
import { checkRateLimit, cleanText, getClientIp, isHttpUrl, isValidEmail, singleLine } from '@/lib/intakeGuard'

const C = brand.colors

// Escape applicant-supplied text before putting it into email HTML.
function h(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request)
    const rate = checkRateLimit(`applications:${ip}`, 10, 10 * 60_000)
    if (!rate.ok) {
      return NextResponse.json(
        { error: 'Too many submissions. Please wait a few minutes and try again.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
      )
    }

    const contentType = request.headers.get('content-type') ?? ''
    let name = '', email = '', role_id = '', role_title = '', cover_note = '', cv_url = ''

    let phone = '', location = '', linkedin_url = '', portfolio_url = '', github_url = '', design_url = '', published_work_url = '', currently_building = ''
    let project_links: { url: string; description: string }[] = []
    let cvFile: File | null = null

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      name                = (formData.get('name')                as string) ?? ''
      email               = (formData.get('email')               as string) ?? ''
      role_id             = (formData.get('role_id')              as string) ?? ''
      role_title          = (formData.get('role_title')           as string) ?? ''
      // The executive form (ExecutiveApplicationForm.tsx) sends its answer
      // as `statement` rather than `cover_note`; keep it as the cover note.
      cover_note          = ((formData.get('cover_note') ?? formData.get('statement')) as string) ?? ''
      phone               = (formData.get('phone')                as string) ?? ''
      location            = (formData.get('location')             as string) ?? ''
      linkedin_url        = (formData.get('linkedin_url')         as string) ?? ''
      portfolio_url       = (formData.get('portfolio_url')        as string) ?? ''
      github_url          = (formData.get('github_url')           as string) ?? ''
      design_url          = (formData.get('design_url')           as string) ?? ''
      published_work_url  = (formData.get('published_work_url')   as string) ?? ''
      currently_building  = (formData.get('currently_building')   as string) ?? ''

      for (let i = 1; i <= 3; i++) {
        const url  = formData.get(`project_link_${i}_url`)  as string | null
        const desc = formData.get(`project_link_${i}_desc`) as string | null
        if (url && url.trim()) {
          project_links.push({ url: normalizeUrl(url), description: desc?.trim() ?? '' })
        }
      }

      cvFile = formData.get('cv') as File | null
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const text   = await request.text()
      const params = new URLSearchParams(text)
      name       = params.get('name')       ?? ''
      email      = params.get('email')      ?? ''
      role_id    = params.get('role_id')    ?? ''
      role_title = params.get('role_title') ?? ''
      cover_note = params.get('cover_note') ?? ''
    } else {
      const body = await request.json()
      name       = body.name       ?? ''
      email      = body.email      ?? ''
      role_id    = body.role_id    ?? ''
      role_title = body.role_title ?? ''
      cover_note = body.cover_note ?? ''
    }

    const safeName = cleanText(name)
    const safeEmail = cleanText(email)
    const safeRoleId = cleanText(role_id)
    const safeRoleTitle = cleanText(role_title)
    const safeCoverNote = cleanText(cover_note)
    const safePhone = cleanText(phone)
    const safeLocation = cleanText(location)
    const safeCurrent = cleanText(currently_building)

    if (!safeName) return NextResponse.json({ error: 'Name is required.' }, { status: 400 })
    if (safeName.length > 200) return NextResponse.json({ error: 'Name is too long.' }, { status: 400 })
    if (!isValidEmail(safeEmail)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
    if (safeRoleId.length > 100 || safeRoleTitle.length > 200) return NextResponse.json({ error: 'Role details are too long.' }, { status: 400 })
    if (safeCoverNote.length > 10000 || safeCurrent.length > 5000) return NextResponse.json({ error: 'Written response is too long.' }, { status: 400 })
    if (safePhone.length > 40 || safeLocation.length > 200) return NextResponse.json({ error: 'Contact details are too long.' }, { status: 400 })

    const safeLink = (raw: string): string | null => {
      const cleaned = cleanText(raw)
      if (!cleaned) return null
      if (cleaned.length > 500) return null
      const normalized = normalizeUrl(cleaned)
      return isHttpUrl(normalized) ? normalized : null
    }
    const cleanProjectLinks = project_links
      .slice(0, 3)
      .map((l) => ({ url: safeLink(l.url) ?? '', description: cleanText(l.description).slice(0, 500) }))
      .filter((l) => l.url)

    name = safeName
    email = safeEmail
    role_id = safeRoleId
    role_title = safeRoleTitle
    cover_note = safeCoverNote
    phone = safePhone
    location = safeLocation
    currently_building = safeCurrent
    project_links = cleanProjectLinks

    let cvBytes: Buffer | null = null
    let checkedCv: CheckedCv | null = null
    if (cvFile && cvFile.size > 0) {
      if (cvFile.size > 10 * 1024 * 1024) {
        return NextResponse.json({ error: 'CV file must be 10 MB or smaller.' }, { status: 400 })
      }
      cvBytes = Buffer.from(await cvFile.arrayBuffer())
      const checked = checkCvFile(cvBytes)
      if ('error' in checked) return NextResponse.json({ error: checked.error }, { status: 400 })
      checkedCv = checked
    }

    const supabase = createServiceClient()

    if (role_id) {
      const { data: role } = await supabase
        .from('roles')
        .select('title, is_active, closes_at')
        .eq('slug', role_id)
        .single()

      if (!role) {
        return NextResponse.json({ error: 'This role could not be found.' }, { status: 404 })
      }

      const { title, is_active, closes_at } = role as { title: string; is_active: boolean; closes_at: string | null }

      if (!is_active) {
        return NextResponse.json({ error: 'This role is no longer accepting applications.' }, { status: 410 })
      }
      if (closes_at && new Date(closes_at) < new Date()) {
        return NextResponse.json({ error: 'This role is no longer accepting applications.' }, { status: 410 })
      }

      role_title = title
    }

    // Open applications store role_id as NULL, which `.eq('role_id', '')`
    // never matches — so they had no duplicate protection at all.
    const duplicateQuery = supabase
      .from('applications')
      .select('id, status')
      .eq('email', email.trim())
      .neq('status', 'rejected')
    const { data: existing } = await (role_id
      ? duplicateQuery.eq('role_id', role_id)
      : duplicateQuery.is('role_id', null)
    ).limit(1).maybeSingle()

    if (existing) {
      return NextResponse.json(
        { error: 'You have already submitted an application for this position.' },
        { status: 409 }
      )
    }

    // Stored last, so a refused application leaves no file behind.
    if (cvBytes && checkedCv) {
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${checkedCv.extension}`
      const path     = `applications/${filename}`

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(path, cvBytes, { contentType: checkedCv.contentType, upsert: false })

      if (!uploadError) {
        const { data } = supabase.storage.from('documents').getPublicUrl(path)
        cv_url = data.publicUrl
      }
    }

    const { error: dbError } = await (supabase.from('applications') as any).insert({
      name:                name.trim(),
      email:               email.trim(),
      role_id:             role_id    || null,
      role_title:          role_title || null,
      cover_note:          cover_note.trim() || null,
      cv_url:              cv_url     || null,
      phone:               phone.trim()               || null,
      location:            location.trim()             || null,
      linkedin_url:        safeLink(linkedin_url),
      portfolio_url:       safeLink(portfolio_url),
      github_url:          safeLink(github_url),
      design_url:          safeLink(design_url),
      published_work_url:  safeLink(published_work_url),
      currently_building:  currently_building.trim()   || null,
      project_links:       project_links.length > 0 ? project_links : null,
      status:              'pending',
    })

    if (dbError) throw new Error(dbError.message)

    // The application is already saved. Notification emails are best-effort:
    // if Brevo is unreachable, throwing here returned a 500 for a stored
    // application, and the candidate's retry then hit the 409 duplicate check.
    try {
      const apiKey = process.env.BREVO_API_KEY
      const senderEmail = process.env.BREVO_SENDER_EMAIL
      if (apiKey && senderEmail) {
      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        signal: AbortSignal.timeout(6000),
        headers: {
          'Content-Type': 'application/json',
          'api-key':      apiKey,
        },
        body: JSON.stringify({
          sender:  { name: `${brand.styledName} Website`, email: senderEmail },
          to:      [{ email: brand.emails.hello, name: brand.styledName }],
          replyTo: { email: email.trim(), name: name.trim() },
          subject: `[${brand.styledName}] New application from ${singleLine(name)}${role_title ? ` - ${singleLine(role_title)}` : ''}`,
          htmlContent: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: ${C['--navy-deep']}; color: ${C['--off-white']};">
              <div style="border-bottom: 2px solid ${C['--orange']}; padding-bottom: 16px; margin-bottom: 24px;">
                <h2 style="margin: 0; font-size: 20px; color: #ffffff;">New job application</h2>
                <p style="margin: 4px 0 0; font-size: 12px; color: ${C['--grey-mid']}; text-transform: uppercase; letter-spacing: 0.1em;">${h(role_title || 'Open application')}</p>
              </div>
              <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); color: ${C['--grey-mid']}; font-size: 12px; width: 120px;">Name</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); color: ${C['--off-white']}; font-size: 14px;">${h(name.trim())}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); color: ${C['--grey-mid']}; font-size: 12px;">Email</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); color: ${C['--orange']}; font-size: 14px;"><a href="mailto:${h(email.trim())}" style="color: ${C['--orange']};">${h(email.trim())}</a></td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); color: ${C['--grey-mid']}; font-size: 12px;">Role</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); color: ${C['--off-white']}; font-size: 14px;">${h(role_title || 'Open application')}</td>
                </tr>
                ${cv_url ? `
                <tr>
                  <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); color: ${C['--grey-mid']}; font-size: 12px;">CV</td>
                  <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); font-size: 14px;"><a href="${h(cv_url)}" style="color: ${C['--orange']};">Download CV →</a></td>
                </tr>` : ''}
              </table>
              ${cover_note.trim() ? `
              <div style="background: ${C['--navy']}; padding: 20px; border-left: 3px solid ${C['--orange']};">
                <p style="margin: 0 0 8px; color: ${C['--grey-mid']}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em;">Cover note</p>
                <p style="margin: 0; color: ${C['--off-white']}; font-size: 14px; line-height: 1.7; white-space: pre-wrap;">${h(cover_note.trim())}</p>
              </div>` : ''}
              <div style="margin-top: 32px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.06);">
                <a href="mailto:${h(email.trim())}?subject=Re: Your application to ${brand.styledName}" style="display: inline-block; padding: 12px 24px; background: ${C['--orange']}; color: #ffffff; text-decoration: none; font-size: 13px;">Reply to ${h(name.trim())} →</a>
              </div>
              <p style="margin-top: 24px; font-size: 11px; color: ${C['--grey-mid']};">This application was submitted via ${brand.urls.websiteDisplay}/careers</p>
            </div>
          `,
        }),
      })

      if (!brevoRes.ok) {
        const brevoError = await brevoRes.json()
        console.error('Brevo error:', brevoError)
      }

      // Send confirmation email to applicant
      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        signal: AbortSignal.timeout(6000),
        headers: {
          'Content-Type': 'application/json',
          'api-key':      apiKey,
        },
        body: JSON.stringify({
          sender:  { name: brand.styledName, email: senderEmail },
          to:      [{ email: email.trim(), name: name.trim() }],
          subject: `We received your application${role_title ? ` - ${singleLine(role_title)}` : ''} | ${brand.styledName}`,
          htmlContent: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: ${C['--navy-deep']}; color: ${C['--off-white']};">
              <div style="border-bottom: 2px solid ${C['--orange']}; padding-bottom: 16px; margin-bottom: 24px;">
                <h2 style="margin: 0; font-size: 20px; color: #ffffff;">Application received.</h2>
                <p style="margin: 4px 0 0; font-size: 12px; color: ${C['--grey-mid']}; text-transform: uppercase; letter-spacing: 0.1em;">${h(role_title || 'Open application')}</p>
              </div>
              <p style="font-size: 15px; color: ${C['--off-white']}; line-height: 1.7; margin-bottom: 16px;">Hi ${h(name.trim())},</p>
              <p style="font-size: 15px; color: ${C['--grey-mid']}; line-height: 1.7; margin-bottom: 24px;">
                Thank you for applying${role_title ? ` for the ${h(role_title)} position` : ''} at ${brand.styledName}. We have received your application and will review it carefully.
              </p>
              <p style="font-size: 15px; color: ${C['--grey-mid']}; line-height: 1.7; margin-bottom: 32px;">
                We read every application and respond to everyone within two weeks. If your background is a strong fit, we will be in touch to discuss next steps.
              </p>
              <div style="background: ${C['--navy']}; padding: 20px; border-left: 3px solid ${C['--orange']}; margin-bottom: 32px;">
                <p style="margin: 0; font-size: 13px; color: ${C['--grey-mid']}; line-height: 1.7;">
                  In the meantime, explore what we are building at <a href="${brand.urls.website}" style="color: ${C['--orange']};">${brand.urls.websiteDisplay}</a>
                </p>
              </div>
              <p style="font-size: 13px; color: ${C['--grey-mid']};">${brand.styledLegalName} · ${brand.address.short}</p>
            </div>
          `,
        }),
      })
      }
    } catch (emailErr) {
      console.error('Application notification email failed:', emailErr)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Applications route error:', err)
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }
}