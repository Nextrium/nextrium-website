export type ApplicantType = 'individual' | 'team'

export interface TeamMember {
  name: string
  handle: string
}

export type AnswerValue = string | string[] | TeamMember[]

export const MAX_TEAM_MEMBERS = 15
export const MAX_LIST_ITEMS = 20

export const PARTICIPATION_FIELD_LABELS: Record<string, string> = {
  applicant_type: 'Applying as',
  social_handle: 'Social handle',
  team_name: 'Team or studio name',
  team_members: 'Team members',
  team_size: 'Team size',
}

const UNSAFE_SCHEME_RE = /^(javascript|data|vbscript|file):/i
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/g

function stripUnsafe(raw: unknown, max: number): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(CONTROL_CHARS_RE, '').trim().slice(0, max)
}

/** Validates a social handle or profile URL while blocking unsafe URI schemes and HTML tags. */
export function cleanSocialHandle(raw: unknown): { value: string } | { error: string } {
  const val = stripUnsafe(raw, 200)
  if (!val) return { value: '' }
  if (val.length < 2) return { error: 'Enter a valid social handle or profile link.' }
  if (UNSAFE_SCHEME_RE.test(val) || /[<>]/.test(val)) {
    return { error: 'Social handle must be a plain handle (like @name) or an http/https profile link.' }
  }
  if (/^https?:\/\//i.test(val)) {
    try {
      const u = new URL(val)
      if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !u.hostname.includes('.')) {
        return { error: 'Social link must be a valid http or https address.' }
      }
      return { value: u.toString() }
    } catch {
      return { error: 'Social link must be a valid http or https address.' }
    }
  }
  return { value: val }
}

/** Validates an array of team members, requiring both a full name and a social handle per entry. */
export function parseTeamMembers(
  raw: unknown,
  options: { required?: boolean; label?: string } = {},
): { members: TeamMember[] } | { error: string } {
  const list = Array.isArray(raw) ? raw : []
  const members: TeamMember[] = []
  const subject = options.label || 'Team members'

  for (let i = 0; i < list.length && members.length < MAX_TEAM_MEMBERS; i++) {
    const entry = list[i]
    if (!entry || typeof entry !== 'object') continue
    const rec = entry as Record<string, unknown>
    const name = stripUnsafe(rec.name, 120)
    const rawHandle = stripUnsafe(rec.handle, 200)

    if (!name && !rawHandle) continue
    if (!name || name.length < 2) {
      return { error: `Enter the full name for member ${i + 1} in ${subject}.` }
    }
    if (!rawHandle) {
      return { error: `Enter a social handle or profile link for ${name}.` }
    }
    const checked = cleanSocialHandle(rawHandle)
    if ('error' in checked) {
      return { error: `${name}: ${checked.error}` }
    }
    members.push({ name, handle: checked.value })
  }

  if (options.required && members.length === 0) {
    return { error: `Add at least one entry with a name and social handle for ${subject}.` }
  }
  return { members }
}

export function isTeamMemberList(value: unknown): value is TeamMember[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (item) =>
        item !== null &&
        typeof item === 'object' &&
        typeof (item as TeamMember).name === 'string' &&
        typeof (item as TeamMember).handle === 'string',
    )
  )
}

/** Formats string, list, or team-member answer values cleanly for CSV exports and summaries. */
export function formatAnswerValue(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (isTeamMemberList(value)) {
    return value.map((m) => `${m.name} (${m.handle})`).join('; ')
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean)
      .join('; ')
  }
  return String(value)
}
