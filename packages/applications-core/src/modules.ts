export const APPLICATION_MODULE_KEYS = [
  'jobs',
  'events',
  'contracts',
  'programs',
  'partnerships',
  'pilots',
] as const

export type ModuleKey = (typeof APPLICATION_MODULE_KEYS)[number]
export type IntakeModuleKey = Exclude<ModuleKey, 'jobs'>
export type DashboardStaffRole = 'admin' | 'moderator' | 'content' | 'community' | 'member'

export type FieldKind = 'text' | 'textarea' | 'url' | 'select' | 'number'

export interface FieldOption {
  value: string
  label: string
}

export interface ModuleFieldDef {
  key: string
  label: string
  kind: FieldKind
  required: boolean
  placeholder?: string
  maxLength?: number
  options?: FieldOption[]
}

export interface StatusStage {
  value: string
  label: string
  tone: 'orange' | 'slate' | 'gold' | 'success' | 'error' | 'muted'
}

export interface ModuleFeatures {
  uploads: boolean
  budget: boolean
  duplicateGuard: boolean
  capacityLimit: boolean
  autoReply: boolean
}

export interface ApplicationModuleRecord {
  key: ModuleKey
  label: string
  plural_label: string
  description: string
  sort_order: number
  is_enabled: boolean
  accepting_submissions: boolean
  allowed_roles: DashboardStaffRole[]
  statuses: StatusStage[]
  features: ModuleFeatures
  updated_at?: string
}

export interface ModulePreset extends Omit<ApplicationModuleRecord, 'updated_at'> {
  fields: ModuleFieldDef[]
  supportsBudget: boolean
  publicListingPath: string
}

const STANDARD_STATUSES: StatusStage[] = [
  { value: 'pending', label: 'Pending', tone: 'orange' },
  { value: 'reviewed', label: 'Reviewed', tone: 'slate' },
  { value: 'shortlisted', label: 'Shortlisted', tone: 'gold' },
  { value: 'accepted', label: 'Accepted', tone: 'success' },
  { value: 'rejected', label: 'Rejected', tone: 'error' },
]

const EVENT_STATUSES: StatusStage[] = [
  { value: 'registered', label: 'Registered', tone: 'orange' },
  { value: 'waitlisted', label: 'Waitlisted', tone: 'gold' },
  { value: 'approved', label: 'Approved', tone: 'slate' },
  { value: 'checked_in', label: 'Checked in', tone: 'success' },
  { value: 'declined', label: 'Declined', tone: 'error' },
]

const CONTRACT_STATUSES: StatusStage[] = [
  { value: 'pending', label: 'Submitted', tone: 'orange' },
  { value: 'scoping', label: 'Scoping', tone: 'slate' },
  { value: 'shortlisted', label: 'Shortlisted', tone: 'gold' },
  { value: 'awarded', label: 'Awarded', tone: 'success' },
  { value: 'declined', label: 'Declined', tone: 'error' },
]

export const MODULE_PRESETS: Record<ModuleKey, ModulePreset> = {
  jobs: {
    key: 'jobs',
    label: 'Job',
    plural_label: 'Jobs',
    description: 'Team and founding executive roles managed through Careers.',
    sort_order: 1,
    is_enabled: true,
    accepting_submissions: true,
    allowed_roles: ['admin', 'moderator'],
    statuses: STANDARD_STATUSES,
    features: { uploads: true, budget: false, duplicateGuard: true, capacityLimit: false, autoReply: true },
    fields: [],
    supportsBudget: false,
    publicListingPath: '/careers',
  },
  events: {
    key: 'events',
    label: 'Event',
    plural_label: 'Events',
    description: 'Hackathons, workshops, summits, and Hub session registrations.',
    sort_order: 2,
    is_enabled: true,
    accepting_submissions: true,
    allowed_roles: ['admin', 'moderator', 'community'],
    statuses: EVENT_STATUSES,
    features: { uploads: true, budget: true, duplicateGuard: true, capacityLimit: true, autoReply: true },
    fields: [
      { key: 'attendance_type', label: 'Joining as', kind: 'select', required: true, options: [{ value: 'individual', label: 'Individual' }, { value: 'team', label: 'Team' }] },
      { key: 'team_name', label: 'Team name', kind: 'text', required: false, maxLength: 120, placeholder: 'Optional if joining solo' },
      { key: 'team_size', label: 'Team size', kind: 'number', required: false, placeholder: '1' },
      { key: 'participation_role', label: 'Role or track', kind: 'select', required: true, options: [{ value: 'attendee', label: 'Attendee' }, { value: 'builder', label: 'Builder' }, { value: 'designer', label: 'Designer' }, { value: 'speaker', label: 'Speaker' }, { value: 'mentor', label: 'Mentor' }] },
      { key: 'profile_url', label: 'LinkedIn or GitHub', kind: 'url', required: false, maxLength: 500, placeholder: 'https://' },
      { key: 'goal', label: 'What you hope to build or learn', kind: 'textarea', required: true, maxLength: 3000 },
    ],
    supportsBudget: true,
    publicListingPath: '/apply/events',
  },
  contracts: {
    key: 'contracts',
    label: 'Contract',
    plural_label: 'Contracts',
    description: 'Paid freelance, vendor, agency, and scoped RFP proposals.',
    sort_order: 3,
    is_enabled: true,
    accepting_submissions: true,
    allowed_roles: ['admin', 'moderator'],
    statuses: CONTRACT_STATUSES,
    features: { uploads: true, budget: true, duplicateGuard: true, capacityLimit: false, autoReply: true },
    fields: [
      { key: 'vendor_name', label: 'Company or studio name', kind: 'text', required: false, maxLength: 160, placeholder: 'Leave blank if applying solo' },
      { key: 'specialty', label: 'Specialty area', kind: 'text', required: true, maxLength: 160, placeholder: 'e.g. Smart contracts, Brand design' },
      { key: 'portfolio_url', label: 'Portfolio or GitHub', kind: 'url', required: true, maxLength: 500, placeholder: 'https://' },
      { key: 'proposal', label: 'Proposal and approach', kind: 'textarea', required: true, maxLength: 6000 },
      { key: 'availability', label: 'Availability timeline', kind: 'text', required: true, maxLength: 200, placeholder: 'e.g. Available immediately for 6 weeks' },
    ],
    supportsBudget: true,
    publicListingPath: '/apply/contracts',
  },
  programs: {
    key: 'programs',
    label: 'Program',
    plural_label: 'Programs',
    description: 'Ambassador onboarding, cohorts, mentorships, and Hub grants.',
    sort_order: 4,
    is_enabled: true,
    accepting_submissions: true,
    allowed_roles: ['admin', 'moderator'],
    statuses: STANDARD_STATUSES,
    features: { uploads: true, budget: true, duplicateGuard: true, capacityLimit: true, autoReply: true },
    fields: [
      { key: 'current_role', label: 'Current role or background', kind: 'text', required: true, maxLength: 160 },
      { key: 'community_or_campus', label: 'Community, campus, or city', kind: 'text', required: false, maxLength: 160 },
      { key: 'profile_url', label: 'LinkedIn, portfolio, or social link', kind: 'url', required: false, maxLength: 500, placeholder: 'https://' },
      { key: 'weekly_hours', label: 'Weekly hours available', kind: 'number', required: true, placeholder: 'e.g. 6' },
      { key: 'motivation', label: 'Why you want to join', kind: 'textarea', required: true, maxLength: 4000 },
      { key: 'plan', label: 'Your goal or community plan', kind: 'textarea', required: true, maxLength: 4000 },
    ],
    supportsBudget: true,
    publicListingPath: '/apply/programs',
  },
  partnerships: {
    key: 'partnerships',
    label: 'Partnership',
    plural_label: 'Partnerships',
    description: 'Sponsors, venture builds, ecosystem partners, and institutions.',
    sort_order: 5,
    is_enabled: true,
    accepting_submissions: true,
    allowed_roles: ['admin', 'moderator'],
    statuses: CONTRACT_STATUSES,
    features: { uploads: true, budget: true, duplicateGuard: false, capacityLimit: false, autoReply: true },
    fields: [
      { key: 'organisation', label: 'Organization name', kind: 'text', required: true, maxLength: 180 },
      { key: 'role_title', label: 'Your role or title', kind: 'text', required: true, maxLength: 140 },
      { key: 'website_url', label: 'Website', kind: 'url', required: false, maxLength: 500, placeholder: 'https://' },
      { key: 'partnership_kind', label: 'Partnership type', kind: 'select', required: true, options: [{ value: 'sponsor', label: 'Sponsor' }, { value: 'venture_build', label: 'Venture build' }, { value: 'ecosystem', label: 'Ecosystem partner' }, { value: 'institution', label: 'Institution' }] },
      { key: 'proposal', label: 'Collaboration proposal', kind: 'textarea', required: true, maxLength: 6000 },
      { key: 'timeline', label: 'Target timeline', kind: 'text', required: false, maxLength: 160 },
    ],
    supportsBudget: true,
    publicListingPath: '/apply/partnerships',
  },
  pilots: {
    key: 'pilots',
    label: 'Product Pilot',
    plural_label: 'Product Pilots',
    description: 'Early access and pilot applications for beta products.',
    sort_order: 6,
    is_enabled: false,
    accepting_submissions: true,
    allowed_roles: ['admin', 'moderator', 'community'],
    statuses: STANDARD_STATUSES,
    features: { uploads: false, budget: false, duplicateGuard: true, capacityLimit: true, autoReply: true },
    fields: [
      { key: 'organisation', label: 'Organization or project', kind: 'text', required: false, maxLength: 180 },
      { key: 'role_title', label: 'Your role', kind: 'text', required: true, maxLength: 140 },
      { key: 'team_size', label: 'Expected user or team size', kind: 'number', required: false, placeholder: 'e.g. 15' },
      { key: 'use_case', label: 'Problem or use case', kind: 'textarea', required: true, maxLength: 4000 },
      { key: 'readiness', label: 'When can you start?', kind: 'select', required: true, options: [{ value: 'immediately', label: 'Immediately' }, { value: '30_days', label: 'Within 30 days' }, { value: 'exploring', label: 'Exploring options' }] },
    ],
    supportsBudget: false,
    publicListingPath: '/apply/pilots',
  },
}

export const INTAKE_MODULE_KEYS: IntakeModuleKey[] = ['events', 'contracts', 'programs', 'partnerships', 'pilots']

export function isModuleKey(raw: unknown): raw is ModuleKey {
  return typeof raw === 'string' && (APPLICATION_MODULE_KEYS as readonly string[]).includes(raw)
}

export function isIntakeModuleKey(raw: unknown): raw is IntakeModuleKey {
  return typeof raw === 'string' && (INTAKE_MODULE_KEYS as readonly string[]).includes(raw)
}

/** Merges DB toggle state over code presets so new fields stay safe before/after SQL changes. */
export function resolveModuleConfig(key: ModuleKey, row?: Partial<ApplicationModuleRecord> | null): ApplicationModuleRecord {
  const preset = MODULE_PRESETS[key]
  return {
    key,
    label: row?.label || preset.label,
    plural_label: row?.plural_label || preset.plural_label,
    description: row?.description || preset.description,
    sort_order: typeof row?.sort_order === 'number' ? row.sort_order : preset.sort_order,
    is_enabled: typeof row?.is_enabled === 'boolean' ? row.is_enabled : preset.is_enabled,
    accepting_submissions: typeof row?.accepting_submissions === 'boolean' ? row.accepting_submissions : preset.accepting_submissions,
    allowed_roles: Array.isArray(row?.allowed_roles) && row.allowed_roles.length > 0 ? row.allowed_roles : preset.allowed_roles,
    statuses: Array.isArray(row?.statuses) && row.statuses.length > 0 ? row.statuses : preset.statuses,
    features: { ...preset.features, ...(row?.features ?? {}) },
    updated_at: row?.updated_at,
  }
}

export function canRoleAccessModule(role: string | null | undefined, config: Pick<ApplicationModuleRecord, 'allowed_roles'>): boolean {
  if (!role) return false
  if (role === 'admin') return true
  return config.allowed_roles.includes(role as DashboardStaffRole)
}
