import { NextResponse } from 'next/server'
import { createServiceClient } from '@nextrium/supabase/server'
import { brand } from '@nextrium/brand'
import { buildContactEmail } from '@/lib/contactEmail'
import { checkRateLimit, cleanText, getClientIp, isValidEmail } from '@/lib/intakeGuard'

const ALLOWED_SUBJECTS = ['services', 'partnership', 'investment', 'press', 'general'] as const

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request)
    const rate = checkRateLimit(`contact:${ip}`, 8, 10 * 60_000)
    if (!rate.ok) {
      return NextResponse.json(
        { error: 'Too many messages. Please wait a few minutes and try again.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
      )
    }

    const body = await request.json()
    const first_name = cleanText(body?.first_name)
    const last_name = cleanText(body?.last_name)
    const email = cleanText(body?.email)
    const organisation = cleanText(body?.organisation)
    const message = cleanText(body?.message)
    const rawSubject = cleanText(body?.subject_type)
    const subject_type = (ALLOWED_SUBJECTS as readonly string[]).includes(rawSubject) ? rawSubject : 'general'

    if (!first_name) return NextResponse.json({ error: 'First name is required.' }, { status: 400 })
    if (!last_name) return NextResponse.json({ error: 'Last name is required.' }, { status: 400 })
    if (!isValidEmail(email)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
    if (!message) return NextResponse.json({ error: 'Message is required.' }, { status: 400 })
    if (first_name.length > 100 || last_name.length > 100 || organisation.length > 200 || message.length > 5000) {
      return NextResponse.json({ error: 'One or more fields are too long.' }, { status: 400 })
    }

    const supabase = createServiceClient()
    const { error: dbError } = await (supabase.from('contact_submissions') as any).insert({
      first_name,
      last_name,
      email,
      organisation: organisation || null,
      subject_type,
      message,
      status: 'new',
    })

    if (dbError) throw new Error(dbError.message)

    // Best-effort notification so a transient email outage never returns 500 after saving.
    try {
      const apiKey = process.env.BREVO_API_KEY
      const senderEmail = process.env.BREVO_SENDER_EMAIL
      if (apiKey && senderEmail) {
      const notification = buildContactEmail({
        firstName: first_name,
        lastName: last_name,
        email,
        organisation,
        subjectType: subject_type,
        message,
      })

      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        signal: AbortSignal.timeout(6000),
        headers: {
          'Content-Type': 'application/json',
          'api-key': apiKey,
        },
        body: JSON.stringify({
          sender: { name: `${brand.styledName} Website`, email: senderEmail },
          to: [{ email: brand.emails.hello, name: brand.styledName }],
          replyTo: { email, name: notification.replyName },
          subject: notification.subject,
          htmlContent: notification.html,
        }),
      })

      if (!brevoRes.ok) {
        const brevoError = await brevoRes.json()
        console.error('Brevo error:', brevoError)
      }
      }
    } catch (emailErr) {
      console.error('Contact notification email failed:', emailErr)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Contact route error:', err)
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }
}