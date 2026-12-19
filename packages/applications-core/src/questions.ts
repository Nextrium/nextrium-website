import { cleanSocialHandle, MAX_LIST_ITEMS, parseTeamMembers, type AnswerValue } from './participation'

export const MAX_CUSTOM_QUESTIONS = 8
export const MAX_QUESTION_OPTIONS = 20

export type CustomQuestionKind =
  | 'short'
  | 'long'
  | 'select'
  | 'multiselect'
  | 'list'
  | 'team_members'

const VALID_QUESTION_KINDS = new Set<CustomQuestionKind>([
  'short',
  'long',
  'select',
  'multiselect',
  'list',
  'team_members',
])

export interface CustomQuestion {
  id: string
  label: string
  kind: CustomQuestionKind
  required: boolean
  options?: string[]
}

function cleanText(raw: unknown, max: number): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/\0/g, '').trim().slice(0, max)
}

function parseQuestionOptions(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split('\n')
      : []
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of list) {
    const val = cleanText(item, 120)
    if (!val || seen.has(val)) continue
    seen.add(val)
    out.push(val)
    if (out.length >= MAX_QUESTION_OPTIONS) break
  }
  return out
}

/** Validates custom questions defined by staff when creating or editing an opportunity. */
export function parseCustomQuestions(raw: unknown): { questions: CustomQuestion[] } | { error: string } {
  if (!Array.isArray(raw)) return { questions: [] }
  const out: CustomQuestion[] = []
  for (let i = 0; i < raw.length && out.length < MAX_CUSTOM_QUESTIONS; i++) {
    const item = raw[i]
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const label = cleanText(rec.label, 200)
    if (!label) continue
    const idRaw = cleanText(rec.id, 40).replace(/[^a-z0-9_]/gi, '')
    const kind: CustomQuestionKind =
      typeof rec.kind === 'string' && VALID_QUESTION_KINDS.has(rec.kind as CustomQuestionKind)
        ? (rec.kind as CustomQuestionKind)
        : 'short'

    if (kind === 'select' || kind === 'multiselect') {
      const options = parseQuestionOptions(rec.options)
      if (options.length < 2) {
        return { error: `Add at least 2 choices for "${label}".` }
      }
      out.push({ id: idRaw || `q_${i + 1}`, label, kind, required: rec.required === true, options })
    } else {
      out.push({ id: idRaw || `q_${i + 1}`, label, kind, required: rec.required === true })
    }
  }
  return { questions: out }
}

/** Validates applicant responses against each custom question's kind, options, and bounds. */
export function parseCustomAnswers(
  customQuestions: CustomQuestion[],
  rawCustom: Record<string, unknown>,
): { customAnswers: Record<string, AnswerValue> } | { error: string } {
  const customAnswers: Record<string, AnswerValue> = {}
  for (const q of customQuestions) {
    const rawVal = rawCustom[q.id]
    if (q.kind === 'select') {
      const val = cleanText(rawVal, 120)
      if (!val) {
        if (q.required) return { error: `Please choose an option for: ${q.label}` }
        continue
      }
      if (!(q.options ?? []).includes(val)) {
        return { error: `Choose a valid option for: ${q.label}` }
      }
      customAnswers[q.id] = val
    } else if (q.kind === 'multiselect') {
      const allowed = new Set(q.options ?? [])
      const items = Array.isArray(rawVal) ? rawVal : typeof rawVal === 'string' && rawVal ? [rawVal] : []
      const picked: string[] = []
      const seen = new Set<string>()
      for (const item of items) {
        const val = cleanText(item, 120)
        if (!val || seen.has(val)) continue
        if (!allowed.has(val)) return { error: `Choose only listed options for: ${q.label}` }
        seen.add(val)
        picked.push(val)
      }
      if (picked.length === 0) {
        if (q.required) return { error: `Please select at least one option for: ${q.label}` }
        continue
      }
      customAnswers[q.id] = picked
    } else if (q.kind === 'list') {
      const list = Array.isArray(rawVal)
        ? rawVal
        : typeof rawVal === 'string'
          ? rawVal.split('\n')
          : []
      const items = list
        .map((entry) => cleanText(entry, 200))
        .filter(Boolean)
        .slice(0, MAX_LIST_ITEMS)
      if (items.length === 0) {
        if (q.required) return { error: `Please add at least one item for: ${q.label}` }
        continue
      }
      customAnswers[q.id] = items
    } else if (q.kind === 'team_members') {
      const res = parseTeamMembers(rawVal, { required: q.required, label: q.label })
      if ('error' in res) return res
      if (res.members.length > 0) customAnswers[q.id] = res.members
    } else {
      const max = q.kind === 'long' ? 4000 : 400
      const val = cleanText(rawVal, max)
      if (!val && q.required) return { error: `Please answer: ${q.label}` }
      if (val) customAnswers[q.id] = val
    }
  }
  return { customAnswers }
}

/** Parses optional built-in individual vs team participation fields for team-enabled modules. */
export function parseTeamParticipation(
  rawAnswers: Record<string, unknown>,
): { fields: Record<string, AnswerValue> } | { error: string } {
  const rawType = cleanText(rawAnswers.applicant_type ?? rawAnswers.attendance_type, 20).toLowerCase() || 'individual'
  if (rawType !== 'individual' && rawType !== 'team') {
    return { error: 'Choose whether you are applying as an individual or a team.' }
  }
  const fields: Record<string, AnswerValue> = { applicant_type: rawType }

  const leadHandleRaw = cleanText(rawAnswers.social_handle, 200)
  if (leadHandleRaw) {
    const checked = cleanSocialHandle(leadHandleRaw)
    if ('error' in checked) return { error: checked.error }
    fields.social_handle = checked.value
  }

  if (rawType === 'team') {
    const teamName = cleanText(rawAnswers.team_name ?? rawAnswers.vendor_name, 160)
    if (teamName.length < 2) return { error: 'Enter your team or studio name.' }
    fields.team_name = teamName

    const membersRes = parseTeamMembers(rawAnswers.team_members, { required: true, label: 'Team members' })
    if ('error' in membersRes) return membersRes
    fields.team_members = membersRes.members
    fields.team_size = String(membersRes.members.length)
  }

  return { fields }
}
