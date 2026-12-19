'use client'

import {
  MAX_CUSTOM_QUESTIONS,
  type CustomQuestion,
  type CustomQuestionKind,
} from '@nextrium/applications-core/opportunity'

interface Props {
  questions: CustomQuestion[]
  onChange: (next: CustomQuestion[]) => void
}

const QUESTION_KINDS: { value: CustomQuestionKind; label: string }[] = [
  { value: 'short', label: 'Short answer' },
  { value: 'long', label: 'Paragraph' },
  { value: 'select', label: 'Choice list (single select)' },
  { value: 'multiselect', label: 'Checklist (multi-select)' },
  { value: 'list', label: 'Applicant list (multiple items)' },
  { value: 'team_members', label: 'Team members (name & social handle)' },
]

export default function CustomQuestionsEditor({ questions, onChange }: Props) {
  function add() {
    if (questions.length >= MAX_CUSTOM_QUESTIONS) return
    onChange([...questions, { id: `q_${Date.now().toString(36)}`, label: '', kind: 'short', required: false }])
  }

  function update(index: number, patch: Partial<CustomQuestion>) {
    onChange(questions.map((q, i) => (i === index ? { ...q, ...patch } : q)))
  }

  function changeKind(index: number, kind: CustomQuestionKind) {
    const current = questions[index]
    const needsOptions = kind === 'select' || kind === 'multiselect'
    update(index, {
      kind,
      options: needsOptions ? (current.options && current.options.length > 0 ? current.options : ['', '']) : undefined,
    })
  }

  function remove(index: number) {
    onChange(questions.filter((_, i) => i !== index))
  }

  return (
    <div className="editor-panel">
      <div className="editor-panel-title">Extra questions (optional, up to {MAX_CUSTOM_QUESTIONS})</div>
      <span className="editor-hint">
        Add short text, paragraphs, choice lists, checklists, applicant-entered lists, or a reusable team roster without changing code.
      </span>

      {questions.map((q, i) => {
        const hasChoices = q.kind === 'select' || q.kind === 'multiselect'
        return (
          <div key={q.id} style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
            <input
              aria-label={`Custom question ${i + 1}`}
              className="editor-input"
              maxLength={200}
              value={q.label}
              onChange={(e) => update(i, { label: e.target.value })}
              placeholder={`Question ${i + 1}…`}
            />
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                aria-label={`Answer type for question ${i + 1}`}
                className="editor-select"
                style={{ width: 'auto', flex: '1 1 220px' }}
                value={q.kind}
                onChange={(e) => changeKind(i, e.target.value as CustomQuestionKind)}
              >
                {QUESTION_KINDS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontFamily: 'var(--font-dm)', fontSize: 13, color: 'var(--off-white)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={q.required}
                  onChange={(e) => update(i, { required: e.target.checked })}
                  style={{ accentColor: 'var(--orange)' }}
                />
                Required
              </label>
              <button
                type="button"
                className="dash-edit-link"
                style={{ marginLeft: 'auto', padding: '6px 10px', minHeight: 34 }}
                onClick={() => remove(i)}
              >
                Remove
              </button>
            </div>

            {hasChoices && (
              <div className="editor-field">
                <label className="editor-label" htmlFor={`cq-opts-${q.id}`}>
                  Choices (one per line, at least 2)
                </label>
                <textarea
                  id={`cq-opts-${q.id}`}
                  className="editor-textarea"
                  style={{ minHeight: 80 }}
                  value={(q.options ?? []).join('\n')}
                  onChange={(e) => update(i, { options: e.target.value.split('\n') })}
                  placeholder={'Option 1\nOption 2\nOption 3'}
                />
              </div>
            )}

            {q.kind === 'list' && (
              <span className="editor-hint">
                Applicants can add multiple entries one by one, such as links, milestones, or deliverables.
              </span>
            )}

            {q.kind === 'team_members' && (
              <span className="editor-hint">
                Collects each member&apos;s full name and social handle. Tick Required when a team roster is mandatory for this listing.
              </span>
            )}
          </div>
        )
      })}

      {questions.length < MAX_CUSTOM_QUESTIONS && (
        <button type="button" className="dash-edit-link" style={{ width: 'fit-content' }} onClick={add}>
          + Add question
        </button>
      )}
    </div>
  )
}
