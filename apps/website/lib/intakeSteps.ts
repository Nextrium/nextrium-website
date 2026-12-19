import { MODULE_PRESETS, type IntakeModuleKey } from '@nextrium/applications-core/modules'
import type { CustomQuestion } from '@nextrium/applications-core/opportunity'
import {
  cleanSocialHandle,
  parseTeamMembers,
  type AnswerValue,
  type ApplicantType,
  type TeamMember,
} from '@nextrium/applications-core/participation'
import { parseCustomAnswers } from '@nextrium/applications-core/questions'

export type IntakeStepId = 'about' | 'details' | 'questions' | 'confirm'

export interface IntakeStepDef {
  id: IntakeStepId
  label: string
}

export interface IntakeDraftState {
  name: string
  email: string
  phone: string
  location: string
  applicantType: ApplicantType
  socialHandle: string
  teamName: string
  teamMembers: TeamMember[]
  answers: Record<string, string>
  customAnswers: Record<string, AnswerValue>
  quoteAmount: string
  checkedTerms: boolean[]
}

const DETAIL_STEP_LABELS: Record<IntakeModuleKey, string> = {
  contracts: 'Proposal',
  events: 'Registration',
  programs: 'Background',
  partnerships: 'Proposal',
  pilots: 'Use case',
}

const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/

function isSafeWebUrl(raw: string): boolean {
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  try {
    const u = new URL(candidate)
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.')
  } catch {
    return false
  }
}

/** Builds only the active steps needed for a listing so applicants never see empty steps. */
export function buildIntakeSteps(
  moduleKey: IntakeModuleKey,
  customQuestionsCount: number,
  termsCount: number,
): IntakeStepDef[] {
  const steps: IntakeStepDef[] = [
    { id: 'about', label: 'About you' },
    { id: 'details', label: DETAIL_STEP_LABELS[moduleKey] },
  ]
  if (customQuestionsCount > 0) steps.push({ id: 'questions', label: 'Questions' })
  if (termsCount > 0) steps.push({ id: 'confirm', label: 'Confirm' })
  return steps
}

/** Validates a single step before advancing, returning field-keyed error messages. */
export function validateIntakeStep(
  stepId: IntakeStepId,
  state: IntakeDraftState,
  config: {
    moduleKey: IntakeModuleKey
    teamIntake: boolean
    allowQuote: boolean
    customQuestions: CustomQuestion[]
    termsCount: number
  },
): Record<string, string> {
  const errors: Record<string, string> = {}

  if (stepId === 'about') {
    if (state.name.trim().length < 2) errors.name = 'Full name is required.'
    if (!EMAIL_RE.test(state.email.trim())) errors.email = 'Enter a valid email address.'

    if (config.teamIntake) {
      if (state.socialHandle.trim()) {
        const checked = cleanSocialHandle(state.socialHandle)
        if ('error' in checked) errors.socialHandle = checked.error
      }
      if (state.applicantType === 'team') {
        if (state.teamName.trim().length < 2) errors.teamName = 'Enter your team or studio name.'
        const membersRes = parseTeamMembers(state.teamMembers, { required: true, label: 'Team members' })
        if ('error' in membersRes) errors.teamMembers = membersRes.error
      }
    }
  }

  if (stepId === 'details') {
    for (const field of MODULE_PRESETS[config.moduleKey].fields) {
      const val = (state.answers[field.key] ?? '').trim()
      if (!val) {
        if (field.required) errors[field.key] = `${field.label} is required.`
        continue
      }
      if (field.kind === 'url' && !isSafeWebUrl(val)) {
        errors[field.key] = `${field.label} must be a valid http or https link.`
      } else if (field.kind === 'number') {
        const n = Number(val)
        if (!Number.isFinite(n) || n < 0 || n > 100000) errors[field.key] = `${field.label} must be a valid number.`
      }
    }
    if (config.allowQuote && state.quoteAmount.trim()) {
      const n = Number(state.quoteAmount.replace(/,/g, '').trim())
      if (!Number.isFinite(n) || n <= 0 || n > 1_000_000_000_000) {
        errors.quoteAmount = 'Enter a valid positive quote amount.'
      }
    }
  }

  if (stepId === 'questions') {
    const res = parseCustomAnswers(config.customQuestions, state.customAnswers)
    if ('error' in res) errors.questions = res.error
  }

  if (stepId === 'confirm' && config.termsCount > 0) {
    const allChecked =
      state.checkedTerms.length >= config.termsCount &&
      state.checkedTerms.slice(0, config.termsCount).every(Boolean)
    if (!allChecked) errors.terms = 'Please confirm all required points before submitting.'
  }

  return errors
}
