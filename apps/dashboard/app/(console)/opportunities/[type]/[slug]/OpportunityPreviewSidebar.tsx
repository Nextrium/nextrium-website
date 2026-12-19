'use client'

import { formatMoney, type BudgetConfig } from '@nextrium/applications-core/budget'
import type { CustomQuestion, CustomQuestionKind } from '@nextrium/applications-core/opportunity'

interface Props {
  budget: BudgetConfig
  outcomes: string[]
  customQuestions: CustomQuestion[]
  terms: string[]
  teamIntake: boolean
}

const KIND_LABELS: Record<CustomQuestionKind, string> = {
  short: 'Short answer',
  long: 'Paragraph',
  select: 'Choice list',
  multiselect: 'Checklist',
  list: 'Applicant list',
  team_members: 'Team members',
}

function summarizeBudget(budget: BudgetConfig): string | null {
  if (!budget.mode || budget.mode === 'none') return null
  if (budget.mode === 'negotiable') return budget.label || 'Negotiable'
  if (budget.mode === 'custom') return budget.label || 'Custom compensation'
  if (budget.mode === 'fixed' && budget.amountMin !== null) {
    return `${budget.label ? `${budget.label}: ` : ''}${formatMoney(budget.amountMin, budget.currency)}`
  }
  if (budget.mode === 'range' && budget.amountMin !== null && budget.amountMax !== null) {
    return `${budget.label ? `${budget.label}: ` : ''}${formatMoney(budget.amountMin, budget.currency)} to ${formatMoney(budget.amountMax, budget.currency)}`
  }
  return budget.label || null
}

export default function OpportunityPreviewSidebar({
  budget,
  outcomes,
  customQuestions,
  terms,
  teamIntake,
}: Props) {
  const budgetText = summarizeBudget(budget)
  const cardStyle: React.CSSProperties = {
    background: 'var(--white)',
    border: '1px solid var(--grey-light)',
    padding: 20,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  }
  const headingStyle: React.CSSProperties = {
    fontFamily: 'var(--font-mono)',
    fontSize: 9,
    letterSpacing: '0.16em',
    textTransform: 'uppercase',
    color: 'var(--slate)',
    paddingBottom: 8,
    borderBottom: '1px solid var(--grey-light)',
  }

  return (
    <>
      {budgetText && (
        <div style={cardStyle}>
          <div style={headingStyle}>Budget / Compensation</div>
          <div style={{ fontFamily: 'var(--font-exo2)', fontWeight: 800, fontSize: 20, color: 'var(--navy-deep)' }}>
            {budgetText}
          </div>
          {budget.allowApplicantQuote && (
            <div style={{ fontFamily: 'var(--font-dm)', fontSize: 13, color: 'var(--slate)' }}>
              Applicants can also submit their own quote.
            </div>
          )}
        </div>
      )}

      {outcomes.length > 0 && (
        <div style={cardStyle}>
          <div style={headingStyle}>Expected outcomes</div>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--navy)', fontFamily: 'var(--font-dm)', fontSize: 14, lineHeight: 1.55 }}>
            {outcomes.map((item, i) => (
              <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span aria-hidden="true" style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--orange)', marginTop: 8, flexShrink: 0 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div style={cardStyle}>
        <div style={headingStyle}>Applicant form preview</div>
        <div style={{ fontFamily: 'var(--font-dm)', fontSize: 13, color: 'var(--navy)', lineHeight: 1.6 }}>
          {teamIntake
            ? 'Supports Individual and Team / Studio applications with required team member names and social handles.'
            : 'Standard individual applicant details.'}
        </div>
        {customQuestions.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--slate)' }}>
              Extra questions ({customQuestions.length})
            </div>
            {customQuestions.map((q) => (
              <div key={q.id} style={{ padding: '8px 10px', background: 'var(--off-white)', border: '1px solid var(--grey-light)' }}>
                <div style={{ fontFamily: 'var(--font-dm)', fontSize: 13, fontWeight: 600, color: 'var(--navy-deep)' }}>
                  {q.label || 'Untitled question'} {q.required ? '*' : ''}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--orange)', marginTop: 2 }}>
                  {KIND_LABELS[q.kind]}
                </div>
              </div>
            ))}
          </div>
        )}
        {terms.length > 0 && (
          <div style={{ fontFamily: 'var(--font-dm)', fontSize: 13, color: 'var(--slate)' }}>
            {terms.length} required confirmation {terms.length === 1 ? 'checkbox' : 'checkboxes'}.
          </div>
        )}
      </div>
    </>
  )
}
