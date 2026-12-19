'use client'

import {
  CURRENCY_META,
  SUPPORTED_CURRENCIES,
  currencyDisplayTag,
  type CurrencyCode,
} from '@nextrium/applications-core/budget'
import { MODULE_PRESETS, type ApplicationModuleRecord, type IntakeModuleKey } from '@nextrium/applications-core/modules'
import type { CustomQuestion } from '@nextrium/applications-core/opportunity'
import type { AnswerValue, ApplicantType, TeamMember } from '@nextrium/applications-core/participation'
import type { IntakeDraftState, IntakeStepId } from '@/lib/intakeSteps'
import CustomQuestionsFields from './CustomQuestionsFields'
import TeamParticipationSection from './TeamParticipationSection'

interface Props {
  stepId: IntakeStepId
  moduleConfig: ApplicationModuleRecord
  customQuestions: CustomQuestion[]
  terms: string[]
  allowQuote: boolean
  state: IntakeDraftState
  quoteCurrency: CurrencyCode
  fileName: string | null
  errors: Record<string, string>
  onPatch: (patch: Partial<IntakeDraftState>) => void
  onChangeQuoteCurrency: (next: CurrencyCode) => void
  onChangeFile: (file: File | null) => void
}

export default function IntakeStepBody({
  stepId,
  moduleConfig,
  customQuestions,
  terms,
  allowQuote,
  state,
  quoteCurrency,
  fileName,
  errors,
  onPatch,
  onChangeQuoteCurrency,
  onChangeFile,
}: Props) {
  const moduleKey = moduleConfig.key as IntakeModuleKey
  const fields = MODULE_PRESETS[moduleKey].fields
  const showTeamIntake = moduleConfig.features.teamIntake === true

  if (stepId === 'about') {
    return (
      <>
        <p className="if-step-desc">Tell us who you are and how we can reach you.</p>
        <div className="if-row">
          <div className="if-group">
            <label className="if-label" htmlFor="if-name">Full name</label>
            <input id="if-name" name="name" autoComplete="name" className="if-input" value={state.name} onChange={(e) => onPatch({ name: e.target.value })} placeholder="Your full name…" />
            {errors.name && <span className="if-field-err">{errors.name}</span>}
          </div>
          <div className="if-group">
            <label className="if-label" htmlFor="if-email">Email address</label>
            <input id="if-email" name="email" type="email" autoComplete="email" spellCheck={false} className="if-input" value={state.email} onChange={(e) => onPatch({ email: e.target.value })} placeholder="you@example.com…" />
            {errors.email && <span className="if-field-err">{errors.email}</span>}
          </div>
        </div>

        <div className="if-row">
          <div className="if-group">
            <label className="if-label" htmlFor="if-phone">Phone (optional)</label>
            <input id="if-phone" name="phone" type="tel" autoComplete="tel" className="if-input" value={state.phone} onChange={(e) => onPatch({ phone: e.target.value })} placeholder="+234 800 000 0000…" />
          </div>
          <div className="if-group">
            <label className="if-label" htmlFor="if-loc">Location (optional)</label>
            <input id="if-loc" name="location" className="if-input" value={state.location} onChange={(e) => onPatch({ location: e.target.value })} placeholder="City, Country…" />
          </div>
        </div>

        {showTeamIntake && (
          <>
            <TeamParticipationSection
              applicantType={state.applicantType}
              socialHandle={state.socialHandle}
              teamName={state.teamName}
              teamMembers={state.teamMembers}
              teamLabel={moduleKey === 'events' ? 'Team name' : 'Team or studio name'}
              onChangeType={(next: ApplicantType) => onPatch({ applicantType: next })}
              onChangeSocialHandle={(next: string) => onPatch({ socialHandle: next })}
              onChangeTeamName={(next: string) => onPatch({ teamName: next })}
              onChangeTeamMembers={(next: TeamMember[]) => onPatch({ teamMembers: next })}
            />
            {errors.socialHandle && <span className="if-field-err">{errors.socialHandle}</span>}
            {errors.teamName && <span className="if-field-err">{errors.teamName}</span>}
            {errors.teamMembers && <span className="if-field-err">{errors.teamMembers}</span>}
          </>
        )}
      </>
    )
  }

  if (stepId === 'details') {
    return (
      <>
        <p className="if-step-desc">Share your experience, approach, and any supporting details.</p>
        {fields.map((f) => (
          <div key={f.key} className="if-group">
            <label className="if-label" htmlFor={`if-${f.key}`}>{f.label}{!f.required ? ' (optional)' : ''}</label>
            {f.kind === 'textarea' ? (
              <textarea id={`if-${f.key}`} className="if-textarea" maxLength={f.maxLength} value={state.answers[f.key] ?? ''} onChange={(e) => onPatch({ answers: { ...state.answers, [f.key]: e.target.value } })} placeholder={f.placeholder} />
            ) : f.kind === 'select' ? (
              <select id={`if-${f.key}`} className="if-select" value={state.answers[f.key] ?? ''} onChange={(e) => onPatch({ answers: { ...state.answers, [f.key]: e.target.value } })}>
                <option value="">Select…</option>
                {(f.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <input id={`if-${f.key}`} className="if-input" type={f.kind === 'number' ? 'number' : f.kind === 'url' ? 'url' : 'text'} maxLength={f.maxLength} value={state.answers[f.key] ?? ''} onChange={(e) => onPatch({ answers: { ...state.answers, [f.key]: e.target.value } })} placeholder={f.placeholder} />
            )}
            {errors[f.key] && <span className="if-field-err">{errors[f.key]}</span>}
          </div>
        ))}

        {allowQuote && (
          <div className="if-row">
            <div className="if-group">
              <label className="if-label" htmlFor="if-quote">Your proposed quote (optional)</label>
              <input id="if-quote" type="number" min="0" step="any" className="if-input" value={state.quoteAmount} onChange={(e) => onPatch({ quoteAmount: e.target.value })} placeholder="e.g. 1500…" />
              {errors.quoteAmount && <span className="if-field-err">{errors.quoteAmount}</span>}
            </div>
            <div className="if-group">
              <label className="if-label" htmlFor="if-qcur">Currency</label>
              <select id="if-qcur" className="if-select" value={quoteCurrency} onChange={(e) => onChangeQuoteCurrency(e.target.value as CurrencyCode)}>
                {SUPPORTED_CURRENCIES.map((c) => <option key={c} value={c}>{currencyDisplayTag(c)} ({CURRENCY_META[c].label})</option>)}
              </select>
            </div>
          </div>
        )}

        {moduleConfig.features.uploads && (
          <div className="if-group">
            <label className="if-label" htmlFor="if-file">Supporting file (optional, PDF/DOC/DOCX/PNG/JPG/WEBP, max 10 MB)</label>
            <input id="if-file" type="file" className="if-input" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp" onChange={(e) => onChangeFile(e.target.files?.[0] ?? null)} />
            {fileName && <span className="if-hint">Attached: {fileName}</span>}
          </div>
        )}
      </>
    )
  }

  if (stepId === 'questions') {
    return (
      <>
        <p className="if-step-desc">A few specific questions for this listing.</p>
        {errors.questions && <div className="if-err" role="alert">{errors.questions}</div>}
        <CustomQuestionsFields
          questions={customQuestions}
          values={state.customAnswers}
          onChange={(id: string, next: AnswerValue) => onPatch({ customAnswers: { ...state.customAnswers, [id]: next } })}
        />
      </>
    )
  }

  return (
    <>
      <p className="if-step-desc">Please review and confirm each point below before submitting.</p>
      {errors.terms && <div className="if-err" role="alert">{errors.terms}</div>}
      <div className="if-pledge-list">
        {terms.map((point, i) => {
          const checked = state.checkedTerms[i] === true
          return (
            <label key={i} className="if-pledge-row">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onPatch({ checkedTerms: state.checkedTerms.map((v, j) => (j === i ? e.target.checked : v)) })}
                style={{ marginTop: 3, accentColor: 'var(--orange)', flexShrink: 0 }}
              />
              <span style={{ color: checked ? 'var(--white)' : 'var(--off-white)' }}>{point}</span>
            </label>
          )
        })}
      </div>
    </>
  )
}
