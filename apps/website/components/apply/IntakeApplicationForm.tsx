'use client'

import { useMemo, useState } from 'react'
import type { CurrencyCode } from '@nextrium/applications-core/budget'
import type { ApplicationModuleRecord, IntakeModuleKey } from '@nextrium/applications-core/modules'
import type { OpportunityRecord } from '@nextrium/applications-core/opportunity'
import type { AnswerValue } from '@nextrium/applications-core/participation'
import SteppedApplicationModal from '@/components/shared/SteppedApplicationModal'
import { buildIntakeSteps, validateIntakeStep, type IntakeDraftState } from '@/lib/intakeSteps'
import IntakeStepBody from './IntakeStepBody'

interface Props {
  moduleConfig: ApplicationModuleRecord
  opportunity: OpportunityRecord
  buttonLabel?: string
}

/**
 * Reusable trigger button and stepped application modal for any modular opportunity.
 * Mirrors CareersApplicationForm so detail pages remain clean and low-scroll.
 */
export default function IntakeApplicationForm({ moduleConfig, opportunity, buttonLabel }: Props) {
  const moduleKey = moduleConfig.key as IntakeModuleKey
  const customQuestions = opportunity.custom_questions ?? []
  const terms = opportunity.terms_points ?? []
  const allowQuote = opportunity.budget_json?.allowApplicantQuote === true
  const showTeamIntake = moduleConfig.features.teamIntake === true

  const steps = useMemo(
    () => buildIntakeSteps(moduleKey, customQuestions.length, terms.length),
    [moduleKey, customQuestions.length, terms.length],
  )

  const [open, setOpen] = useState(false)
  const [stepIdx, setStepIdx] = useState(0)
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [submitError, setSubmitError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [quoteCurrency, setQuoteCurrency] = useState<CurrencyCode>(opportunity.budget_json?.currency ?? 'USD')
  const [file, setFile] = useState<File | null>(null)
  const [state, setState] = useState<IntakeDraftState>(() => ({
    name: '',
    email: '',
    phone: '',
    location: '',
    applicantType: 'individual',
    socialHandle: '',
    teamName: '',
    teamMembers: [{ name: '', handle: '' }],
    answers: {},
    customAnswers: {},
    quoteAmount: '',
    checkedTerms: terms.map(() => false),
  }))

  const activeStep = steps[stepIdx] ?? steps[0]

  function patchState(patch: Partial<IntakeDraftState>) {
    setState((prev) => ({ ...prev, ...patch }))
    setFieldErrors({})
    setSubmitError('')
  }

  function openModal() {
    setStepIdx(0)
    setFieldErrors({})
    setSubmitError('')
    if (status === 'error') setStatus('idle')
    setOpen(true)
  }

  function validateCurrent(): boolean {
    const errs = validateIntakeStep(activeStep.id, state, {
      moduleKey,
      teamIntake: showTeamIntake,
      allowQuote,
      customQuestions,
      termsCount: terms.length,
    })
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  function handleNext() {
    if (!validateCurrent()) return
    setStepIdx((i) => Math.min(i + 1, steps.length - 1))
  }

  function handleBack() {
    setFieldErrors({})
    setSubmitError('')
    setStepIdx((i) => Math.max(i - 1, 0))
  }

  async function handleSubmit() {
    if (!validateCurrent()) return
    setStatus('submitting')
    setSubmitError('')

    const combinedAnswers: Record<string, AnswerValue> = { ...state.answers }
    if (showTeamIntake) {
      combinedAnswers.applicant_type = state.applicantType
      if (state.socialHandle.trim()) combinedAnswers.social_handle = state.socialHandle
      if (state.applicantType === 'team') {
        combinedAnswers.team_name = state.teamName
        combinedAnswers.team_members = state.teamMembers
      }
    }

    const fd = new FormData()
    fd.append('opportunity_slug', opportunity.slug)
    fd.append('name', state.name)
    fd.append('email', state.email)
    fd.append('phone', state.phone)
    fd.append('location', state.location)
    fd.append('answers_json', JSON.stringify(combinedAnswers))
    fd.append('custom_answers_json', JSON.stringify(state.customAnswers))
    fd.append('terms_accepted_json', JSON.stringify(state.checkedTerms))
    if (allowQuote && state.quoteAmount.trim()) {
      fd.append('quote_amount', state.quoteAmount)
      fd.append('quote_currency', quoteCurrency)
    }
    if (file) fd.append('attachment', file)

    try {
      const res = await fetch(`/api/intake/${moduleKey}`, { method: 'POST', body: fd })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setSubmitError(json.error ?? 'Could not submit your application. Please try again.')
        setStatus('error')
        return
      }
      setStatus('success')
    } catch {
      setSubmitError('Could not submit your application. Please try again.')
      setStatus('error')
    }
  }

  return (
    <>
      <style>{`
        .if-trigger { display: inline-flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 24px; min-height: 52px; width: 100%; background: var(--orange); border: 1px solid var(--orange); color: var(--white); font-family: var(--font-dm); font-size: 14px; cursor: pointer; transition: background var(--transition-base); }
        .if-trigger:hover { background: var(--orange-f); }
        .if-trigger:focus-visible { outline: 2px solid var(--orange); outline-offset: 2px; }
        .if-step-desc { font-family: var(--font-dm); font-size: 13px; color: var(--grey-mid); line-height: 1.6; margin: 0; }
        .if-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .if-group { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
        .if-label { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--grey-mid); }
        .if-sub-label { font-family: var(--font-dm); font-size: 12px; color: var(--grey-mid); }
        .if-hint { font-family: var(--font-dm); font-size: 12px; color: var(--grey-mid); margin: 0; line-height: 1.5; }
        .if-field-err { font-family: var(--font-dm); font-size: 12px; color: var(--error); }
        .if-input, .if-select, .if-textarea { background: var(--navy-mid); border: 1px solid rgba(255,255,255,0.1); color: var(--white); font-family: var(--font-dm); font-size: 14px; padding: 11px 14px; width: 100%; min-height: 44px; }
        .if-input:focus-visible, .if-select:focus-visible, .if-textarea:focus-visible, .if-seg-btn:focus-visible, .if-ghost-btn:focus-visible { outline: 2px solid var(--orange); outline-offset: 2px; }
        .if-textarea { resize: vertical; min-height: 104px; }
        .if-team-box { display: flex; flex-direction: column; gap: 14px; padding: 16px; background: color-mix(in srgb, var(--navy-mid) 55%, transparent); border: 1px solid rgba(255,255,255,0.08); }
        .if-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .if-seg-btn { min-height: 44px; padding: 10px 12px; background: var(--navy-mid); border: 1px solid rgba(255,255,255,0.12); color: var(--grey-mid); font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; cursor: pointer; transition: border-color var(--transition-base), color var(--transition-base), background var(--transition-base); }
        .if-seg-btn.active { border-color: var(--orange); color: var(--white); background: color-mix(in srgb, var(--orange) 14%, var(--navy-mid)); }
        .if-fieldset { border: 1px solid rgba(255,255,255,0.08); padding: 14px; margin: 0; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
        .if-fieldset > legend { padding: 0 6px; }
        .if-repeat-list { display: flex; flex-direction: column; gap: 10px; }
        .if-member-row { display: grid; grid-template-columns: 1fr 1fr auto; gap: 10px; align-items: end; }
        .if-list-row { display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: center; }
        .if-check-grid { display: flex; flex-direction: column; gap: 8px; }
        .if-check-row { display: flex; gap: 10px; align-items: flex-start; cursor: pointer; font-family: var(--font-dm); font-size: 14px; color: var(--off-white); line-height: 1.5; padding: 4px 0; }
        .if-pledge-list { display: flex; flex-direction: column; }
        .if-pledge-row { display: flex; align-items: flex-start; gap: 12px; padding: 14px 0; border-bottom: 1px solid rgba(255,255,255,0.08); cursor: pointer; font-family: var(--font-dm); font-size: 13px; line-height: 1.6; }
        .if-pledge-row:first-child { border-top: 1px solid rgba(255,255,255,0.08); }
        .if-ghost-btn { min-height: 44px; padding: 8px 14px; background: none; border: 1px solid rgba(255,255,255,0.16); color: var(--off-white); font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; cursor: pointer; white-space: nowrap; transition: border-color var(--transition-base), color var(--transition-base); }
        .if-ghost-btn:hover { border-color: var(--orange); color: var(--white); }
        .if-err { padding: 10px 14px; font-family: var(--font-dm); font-size: 13px; color: var(--error); border: 1px solid color-mix(in srgb, var(--error) 35%, transparent); background: color-mix(in srgb, var(--error) 8%, transparent); }
        @media (max-width: 640px) { .if-row, .if-member-row { grid-template-columns: 1fr; } }
      `}</style>

      <button type="button" className="if-trigger" onClick={openModal}>
        <span>{buttonLabel ?? `Apply for this ${moduleConfig.label.toLowerCase()}`}</span>
        <span aria-hidden="true">→</span>
      </button>

      <SteppedApplicationModal
        open={open}
        onClose={() => setOpen(false)}
        title={`Apply: ${opportunity.title}`}
        subtitle={moduleConfig.label}
        steps={steps}
        currentStepIndex={stepIdx}
        submitting={status === 'submitting'}
        submitLabel={`Submit ${moduleConfig.label.toLowerCase()} application`}
        error={submitError}
        succeeded={status === 'success'}
        successTitle="Application received."
        successMessage={`Thank you for applying for ${opportunity.title}. We sent a confirmation receipt to your email and our team will follow up directly.`}
        onBack={handleBack}
        onNext={handleNext}
        onSubmit={handleSubmit}
      >
        <IntakeStepBody
          stepId={activeStep.id}
          moduleConfig={moduleConfig}
          customQuestions={customQuestions}
          terms={terms}
          allowQuote={allowQuote}
          state={state}
          quoteCurrency={quoteCurrency}
          fileName={file?.name ?? null}
          errors={fieldErrors}
          onPatch={patchState}
          onChangeQuoteCurrency={setQuoteCurrency}
          onChangeFile={setFile}
        />
      </SteppedApplicationModal>
    </>
  )
}
