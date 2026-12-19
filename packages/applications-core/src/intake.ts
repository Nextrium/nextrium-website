import { isCurrencyCode, type CurrencyCode } from './budget'
import { MODULE_PRESETS, type IntakeModuleKey } from './modules'
import type { CustomQuestion } from './opportunity'
import type { AnswerValue } from './participation'
import { parseCustomAnswers, parseTeamParticipation } from './questions'

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024

export interface CheckedAttachment {
  extension: 'pdf' | 'doc' | 'docx' | 'png' | 'jpg' | 'webp'
  contentType: string
}

export interface AttachmentMeta {
  name: string
  path: string
  size: number
  contentType: string
}

export interface ParsedQuote {
  amount: number
  currency: CurrencyCode
  usdRateAtSubmit: number | null
}

export interface ParsedIntakeSubmission {
  applicantName: string
  applicantEmail: string
  phone: string | null
  location: string | null
  organisation: string | null
  answers: Record<string, AnswerValue>
  customAnswers: Record<string, AnswerValue>
  quote: ParsedQuote | null
}

const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
const startsWith = (b: Uint8Array, sig: number[]) =>
  b.length >= sig.length && sig.every((v, i) => b[i] === v)

/** Detects permitted upload file types by real leading bytes rather than filename or MIME header. */
export function checkAttachmentFile(bytes: Uint8Array): CheckedAttachment | { error: string } {
  const rejected = 'Upload a PDF, DOC, DOCX, PNG, JPG, or WEBP file.'
  if (bytes.length === 0) return { error: rejected }
  if (bytes.length > MAX_ATTACHMENT_BYTES) return { error: 'Attachment must be 10 MB or smaller.' }
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return { extension: 'pdf', contentType: 'application/pdf' }
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return { extension: 'doc', contentType: 'application/msword' }
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    const sample = Buffer.from(bytes).includes('word/')
    if (sample) return { extension: 'docx', contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
  }
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { extension: 'png', contentType: 'image/png' }
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { extension: 'jpg', contentType: 'image/jpeg' }
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && bytes.length >= 12 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return { extension: 'webp', contentType: 'image/webp' }
  }
  return { error: rejected }
}

function cleanText(raw: unknown, max: number): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/\0/g, '').trim().slice(0, max)
}

function safeWebUrl(raw: string): string | null {
  if (!raw) return null
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  try {
    const u = new URL(candidate)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    if (!u.hostname.includes('.')) return null
    return u.toString()
  } catch {
    return null
  }
}

export function parseIntakeSubmission(
  moduleKey: IntakeModuleKey,
  raw: Record<string, unknown>,
  options: {
    customQuestions?: CustomQuestion[]
    termsCount?: number
    allowQuote?: boolean
    teamIntake?: boolean
    usdRateLookup?: (currency: CurrencyCode) => number | null
  } = {},
): { submission: ParsedIntakeSubmission } | { error: string } {
  const applicantName = cleanText(raw.name, 200)
  const applicantEmail = cleanText(raw.email, 254).toLowerCase()
  const phone = cleanText(raw.phone, 40) || null
  const location = cleanText(raw.location, 180) || null

  if (!applicantName || applicantName.length < 2) return { error: 'Full name is required.' }
  if (!applicantEmail || /[\r\n]/.test(applicantEmail) || !EMAIL_RE.test(applicantEmail)) {
    return { error: 'Enter a valid email address.' }
  }

  const preset = MODULE_PRESETS[moduleKey]
  const rawAnswers = (raw.answers && typeof raw.answers === 'object' ? raw.answers : raw) as Record<string, unknown>
  const answers: Record<string, AnswerValue> = {}

  const useTeamIntake = options.teamIntake ?? preset.features.teamIntake
  if (useTeamIntake) {
    const teamRes = parseTeamParticipation(rawAnswers)
    if ('error' in teamRes) return teamRes
    Object.assign(answers, teamRes.fields)
  }

  for (const field of preset.fields) {
    const max = field.maxLength ?? 4000
    const val = cleanText(rawAnswers[field.key], max)
    if (!val) {
      if (field.required) return { error: `${field.label} is required.` }
      continue
    }
    if (field.kind === 'url') {
      const normalized = safeWebUrl(val)
      if (!normalized) return { error: `${field.label} must be a valid http or https link.` }
      answers[field.key] = normalized
    } else if (field.kind === 'select' && field.options) {
      if (!field.options.some((o) => o.value === val)) {
        return { error: `Choose a valid option for ${field.label}.` }
      }
      answers[field.key] = val
    } else if (field.kind === 'number') {
      const n = Number(val)
      if (!Number.isFinite(n) || n < 0 || n > 100000) return { error: `${field.label} must be a valid number.` }
      answers[field.key] = String(n)
    } else {
      answers[field.key] = val
    }
  }

  const customQuestions = options.customQuestions ?? []
  const rawCustom = (raw.customAnswers && typeof raw.customAnswers === 'object' ? raw.customAnswers : {}) as Record<string, unknown>
  const customRes = parseCustomAnswers(customQuestions, rawCustom)
  if ('error' in customRes) return customRes
  const customAnswers = customRes.customAnswers

  const termsCount = options.termsCount ?? 0
  if (termsCount > 0) {
    const accepted = Array.isArray(raw.termsAccepted) ? raw.termsAccepted : []
    const allChecked = accepted.length >= termsCount && accepted.slice(0, termsCount).every((v) => v === true)
    if (!allChecked) return { error: 'Please confirm all required terms before submitting.' }
  }

  let quote: ParsedQuote | null = null
  if (options.allowQuote && raw.quoteAmount !== undefined && raw.quoteAmount !== null && String(raw.quoteAmount).trim() !== '') {
    const amount = Number(String(raw.quoteAmount).replace(/,/g, '').trim())
    const currency = isCurrencyCode(raw.quoteCurrency) ? raw.quoteCurrency : 'USD'
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000_000) {
      return { error: 'Enter a valid positive quote amount.' }
    }
    const usdRateAtSubmit = currency === 'USD' ? 1 : (options.usdRateLookup?.(currency) ?? null)
    quote = { amount, currency, usdRateAtSubmit }
  }

  const firstString = (v: AnswerValue | undefined) => (typeof v === 'string' && v ? v : null)
  const organisation = firstString(answers.organisation) || firstString(answers.team_name) || firstString(answers.vendor_name) || null

  return {
    submission: {
      applicantName,
      applicantEmail,
      phone,
      location,
      organisation,
      answers,
      customAnswers,
      quote,
    },
  }
}
