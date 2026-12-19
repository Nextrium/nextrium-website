'use client'

import type { CustomQuestion } from '@nextrium/applications-core/opportunity'
import { MAX_LIST_ITEMS, type AnswerValue, type TeamMember } from '@nextrium/applications-core/participation'
import TeamMembersInput from './TeamMembersInput'

interface Props {
  questions: CustomQuestion[]
  values: Record<string, AnswerValue>
  onChange: (questionId: string, next: AnswerValue) => void
}

export default function CustomQuestionsFields({ questions, values, onChange }: Props) {
  if (questions.length === 0) return null

  return (
    <>
      {questions.map((q) => {
        const val = values[q.id]

        if (q.kind === 'select') {
          const selected = typeof val === 'string' ? val : ''
          return (
            <div key={q.id} className="if-group">
              <label className="if-label" htmlFor={`if-q-${q.id}`}>
                {q.label}{!q.required ? ' (optional)' : ''}
              </label>
              <select
                id={`if-q-${q.id}`}
                name={`custom_${q.id}`}
                className="if-select"
                required={q.required}
                value={selected}
                onChange={(e) => onChange(q.id, e.target.value)}
              >
                <option value="">Select…</option>
                {(q.options ?? []).map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          )
        }

        if (q.kind === 'multiselect') {
          const picked = Array.isArray(val) && val.every((x) => typeof x === 'string') ? (val as string[]) : []
          const toggle = (opt: string, checked: boolean) => {
            const next = checked ? [...picked, opt] : picked.filter((item) => item !== opt)
            onChange(q.id, next)
          }
          return (
            <fieldset key={q.id} className="if-fieldset">
              <legend className="if-label">
                {q.label}{!q.required ? ' (optional)' : ''}
              </legend>
              <div className="if-check-grid">
                {(q.options ?? []).map((opt, idx) => {
                  const isChecked = picked.includes(opt)
                  return (
                    <label key={opt} className="if-check-row" htmlFor={`if-q-${q.id}-${idx}`}>
                      <input
                        id={`if-q-${q.id}-${idx}`}
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => toggle(opt, e.target.checked)}
                        style={{ accentColor: 'var(--orange)', marginTop: 2 }}
                      />
                      <span>{opt}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          )
        }

        if (q.kind === 'list') {
          const rawList = Array.isArray(val) && val.every((x) => typeof x === 'string') ? (val as string[]) : []
          const rows = rawList.length > 0 ? rawList : ['']
          return (
            <fieldset key={q.id} className="if-fieldset">
              <legend className="if-label">
                {q.label}{!q.required ? ' (optional)' : ''}
              </legend>
              <div className="if-repeat-list">
                {rows.map((entry, idx) => (
                  <div key={idx} className="if-list-row">
                    <input
                      aria-label={`${q.label} item ${idx + 1}`}
                      autoComplete="off"
                      className="if-input"
                      maxLength={200}
                      required={q.required && idx === 0}
                      value={entry}
                      onChange={(e) => {
                        const next = rows.map((r, j) => (j === idx ? e.target.value : r))
                        onChange(q.id, next)
                      }}
                      placeholder={`Item ${idx + 1}…`}
                    />
                    {rows.length > 1 && (
                      <button
                        type="button"
                        className="if-ghost-btn"
                        aria-label={`Remove item ${idx + 1} from ${q.label}`}
                        onClick={() => {
                          const next = rows.filter((_, j) => j !== idx)
                          onChange(q.id, next.length > 0 ? next : [''])
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {rows.length < MAX_LIST_ITEMS && (
                <button
                  type="button"
                  className="if-ghost-btn"
                  style={{ width: 'fit-content' }}
                  onClick={() => onChange(q.id, [...rows, ''])}
                >
                  + Add item
                </button>
              )}
            </fieldset>
          )
        }

        if (q.kind === 'team_members') {
          const members: TeamMember[] = Array.isArray(val)
            ? (val.filter((x) => x && typeof x === 'object') as TeamMember[])
            : []
          return (
            <TeamMembersInput
              key={q.id}
              idPrefix={`if-q-${q.id}`}
              label={q.label}
              hint="Add each person's full name and social handle (X, LinkedIn, or GitHub)."
              required={q.required}
              members={members}
              onChange={(next) => onChange(q.id, next)}
            />
          )
        }

        const textVal = typeof val === 'string' ? val : ''
        return (
          <div key={q.id} className="if-group">
            <label className="if-label" htmlFor={`if-q-${q.id}`}>
              {q.label}{!q.required ? ' (optional)' : ''}
            </label>
            {q.kind === 'long' ? (
              <textarea
                id={`if-q-${q.id}`}
                name={`custom_${q.id}`}
                className="if-textarea"
                required={q.required}
                maxLength={4000}
                value={textVal}
                onChange={(e) => onChange(q.id, e.target.value)}
              />
            ) : (
              <input
                id={`if-q-${q.id}`}
                name={`custom_${q.id}`}
                autoComplete="off"
                className="if-input"
                required={q.required}
                maxLength={400}
                value={textVal}
                onChange={(e) => onChange(q.id, e.target.value)}
              />
            )}
          </div>
        )
      })}
    </>
  )
}
