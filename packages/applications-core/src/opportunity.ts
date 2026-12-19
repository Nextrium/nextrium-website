import { parseBudgetInput, type BudgetConfig, EMPTY_BUDGET } from './budget'
import { isIntakeModuleKey, type IntakeModuleKey } from './modules'
import {
  MAX_CUSTOM_QUESTIONS,
  MAX_QUESTION_OPTIONS,
  parseCustomQuestions,
  type CustomQuestion,
  type CustomQuestionKind,
} from './questions'

export { MAX_CUSTOM_QUESTIONS, MAX_QUESTION_OPTIONS, type CustomQuestion, type CustomQuestionKind }
export const MAX_OUTCOMES = 10
export const MAX_TERMS_POINTS = 8

export interface OpportunityRecord {
  id: string
  module_key: IntakeModuleKey
  slug: string
  title: string
  summary: string
  description: string
  cover_image_url: string | null
  location: string | null
  timeline: string | null
  expected_outcomes: string[]
  budget_json: BudgetConfig
  custom_questions: CustomQuestion[]
  terms_points: string[]
  capacity: number | null
  closes_at: string | null
  linked_entity_type: 'event' | 'product' | null
  linked_entity_slug: string | null
  is_published: boolean
  published_at: string | null
  created_by?: string | null
  created_at: string
  updated_at: string
}

export interface ParsedOpportunityInput {
  module_key: IntakeModuleKey
  slug: string
  title: string
  summary: string
  description: string
  cover_image_url: string | null
  location: string | null
  timeline: string | null
  expected_outcomes: string[]
  budget_json: BudgetConfig
  custom_questions: CustomQuestion[]
  terms_points: string[]
  capacity: number | null
  closes_at: string | null
  linked_entity_type: 'event' | 'product' | null
  linked_entity_slug: string | null
  is_published: boolean
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function slugifyOpportunity(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

function clean(raw: unknown, max: number): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/\0/g, '').trim().slice(0, max)
}

/** Counts visible non-markup characters in linear time without regex tag stripping. */
export function countVisibleBriefChars(html: string): number {
  let count = 0
  let inTag = false
  let prevSpace = true
  for (let i = 0; i < html.length; i++) {
    const ch = html[i]
    if (ch === '<') {
      inTag = true
      continue
    }
    if (ch === '>') {
      inTag = false
      continue
    }
    if (inTag) continue
    const isSpace = ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r'
    if (isSpace) {
      if (!prevSpace) {
        count++
        prevSpace = true
      }
    } else {
      count++
      prevSpace = false
    }
  }
  return prevSpace && count > 0 ? count - 1 : count
}

function safeCoverUrl(raw: unknown): string | null {
  const val = clean(raw, 500)
  if (!val) return null
  try {
    const u = new URL(val)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

function parseLines(raw: unknown, maxItems: number, maxLen: number): string[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split('\n')
      : []
  return list
    .map((item) => clean(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems)
}

export function parseOpportunityInput(
  raw: unknown,
): { data: ParsedOpportunityInput } | { error: string } {
  if (!raw || typeof raw !== 'object') return { error: 'Invalid listing details.' }
  const input = raw as Record<string, unknown>

  if (!isIntakeModuleKey(input.moduleKey)) return { error: 'Choose a valid application type.' }
  const title = clean(input.title, 180)
  if (title.length < 3) return { error: 'Title must be at least 3 characters.' }

  const slug = slugifyOpportunity(clean(input.slug, 80) || title)
  if (!slug || slug === 'new' || !SLUG_RE.test(slug)) {
    return { error: 'Choose a valid URL slug (letters, numbers, and hyphens only).' }
  }

  const summary = clean(input.summary, 320)
  if (summary.length < 10) return { error: 'Short summary must be at least 10 characters.' }

  const description = clean(input.description, 30000)
  if (countVisibleBriefChars(description) < 10) {
    return { error: 'Add a full brief before saving.' }
  }

  const budgetRes = parseBudgetInput(input.budget ?? EMPTY_BUDGET)
  if ('error' in budgetRes) return budgetRes

  let capacity: number | null = null
  if (input.capacity !== null && input.capacity !== undefined && input.capacity !== '') {
    const n = Number(input.capacity)
    if (!Number.isInteger(n) || n < 1 || n > 100000) {
      return { error: 'Capacity must be a whole number between 1 and 100,000.' }
    }
    capacity = n
  }

  let closesAt: string | null = null
  if (typeof input.closesAt === 'string' && input.closesAt.trim()) {
    const d = new Date(input.closesAt.trim())
    if (Number.isNaN(d.getTime())) return { error: 'Enter a valid closing date.' }
    closesAt = d.toISOString()
  }

  let linkedType: 'event' | 'product' | null = null
  let linkedSlug: string | null = null
  if (input.linkedEntityType === 'event' || input.linkedEntityType === 'product') {
    const s = slugifyOpportunity(clean(input.linkedEntitySlug, 80))
    if (s) {
      linkedType = input.linkedEntityType
      linkedSlug = s
    }
  }

  const questionsRes = parseCustomQuestions(input.customQuestions)
  if ('error' in questionsRes) return questionsRes

  return {
    data: {
      module_key: input.moduleKey,
      slug,
      title,
      summary,
      description,
      cover_image_url: safeCoverUrl(input.coverImageUrl),
      location: clean(input.location, 160) || null,
      timeline: clean(input.timeline, 160) || null,
      expected_outcomes: parseLines(input.expectedOutcomes, MAX_OUTCOMES, 240),
      budget_json: budgetRes.budget,
      custom_questions: questionsRes.questions,
      terms_points: parseLines(input.termsPoints, MAX_TERMS_POINTS, 300),
      capacity,
      closes_at: closesAt,
      linked_entity_type: linkedType,
      linked_entity_slug: linkedSlug,
      is_published: input.isPublished === true,
    },
  }
}

/** Returns true only while published and before any optional closing timestamp. */
export function isOpportunityOpen(
  opp: Pick<OpportunityRecord, 'is_published' | 'closes_at'>,
  now: Date = new Date(),
): boolean {
  if (!opp.is_published) return false
  if (opp.closes_at && new Date(opp.closes_at).getTime() <= now.getTime()) return false
  return true
}

export type SubmissionAvailability =
  | { allowed: true }
  | { allowed: false; reason: 'module_disabled' | 'unpublished' | 'submissions_paused' | 'closed' }

/** Single source of truth for public page and POST /api/intake/[type] availability. */
export function canAcceptOpportunitySubmission(
  moduleConfig: { is_enabled: boolean; accepting_submissions: boolean } | null | undefined,
  opportunity: Pick<OpportunityRecord, 'is_published' | 'closes_at'> | null | undefined,
  now: Date = new Date(),
): SubmissionAvailability {
  if (!moduleConfig || !moduleConfig.is_enabled) return { allowed: false, reason: 'module_disabled' }
  if (!opportunity || !opportunity.is_published) return { allowed: false, reason: 'unpublished' }
  if (!moduleConfig.accepting_submissions) return { allowed: false, reason: 'submissions_paused' }
  if (!isOpportunityOpen(opportunity, now)) return { allowed: false, reason: 'closed' }
  return { allowed: true }
}

export function formatClosingDate(iso: string | null): string {
  if (!iso) return 'Open until filled'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Open'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
