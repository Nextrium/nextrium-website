import { createServiceClient } from '@nextrium/supabase/server'

export interface DirectEmailInput {
  sender: { name: string; email: string }
  to: { name: string; email: string }
  replyTo?: { name: string; email: string }
  subject: string
  htmlContent: string
  /** Short plain summary or HTML stored in email_logs.body. */
  logBody?: string
  sentBy: string
}

export interface DirectEmailResult {
  ok: boolean
  error?: string
}

/**
 * Sends a pre-rendered branded HTML email via Brevo with explicit sender/replyTo
 * and records successful deliveries in email_logs for dashboard audit visibility.
 */
export async function sendDirectBrandedEmail(input: DirectEmailInput): Promise<DirectEmailResult> {
  const apiKey = process.env.BREVO_API_KEY
  if (!apiKey) {
    return { ok: false, error: 'Email delivery is not configured.' }
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      signal: AbortSignal.timeout(6000),
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: { name: input.sender.name, email: input.sender.email },
        to: [{ name: input.to.name, email: input.to.email }],
        ...(input.replyTo ? { replyTo: { name: input.replyTo.name, email: input.replyTo.email } } : {}),
        subject: input.subject,
        htmlContent: input.htmlContent,
      }),
    })

    if (!res.ok) {
      const payload = await res.json().catch(() => ({}))
      const msg = typeof payload?.message === 'string' ? payload.message : `Brevo returned ${res.status}`
      console.error(`[email:${input.sentBy}] send failed:`, msg)
      return { ok: false, error: msg }
    }

    try {
      const supabase = createServiceClient()
      const { error: logErr } = await (supabase.from('email_logs') as any).insert({
        subject: input.subject,
        body: (input.logBody ?? input.subject).slice(0, 5000),
        recipients: [{ name: input.to.name, email: input.to.email.toLowerCase() }],
        sent_by: input.sentBy,
        status: 'sent',
        sender_name: input.sender.name,
        sender_email: input.sender.email,
        attachments: [],
      })
      if (logErr) console.error(`[email:${input.sentBy}] email_logs insert failed:`, logErr.message)
    } catch (logEx) {
      console.error(`[email:${input.sentBy}] email_logs exception:`, logEx instanceof Error ? logEx.message : logEx)
    }

    return { ok: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error sending email.'
    console.error(`[email:${input.sentBy}] exception:`, msg)
    return { ok: false, error: msg }
  }
}
