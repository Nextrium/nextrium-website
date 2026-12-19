'use client'

import { MAX_CUSTOM_QUESTIONS, type CustomQuestion } from '@nextrium/applications-core/opportunity'

interface Props {
  questions: CustomQuestion[]
  onChange: (next: CustomQuestion[]) => void
}

export default function CustomQuestionsEditor({ questions, onChange }: Props) {
  function add() {
    if (questions.length >= MAX_CUSTOM_QUESTIONS) return
    onChange([...questions, { id: `q_${Date.now().toString(36)}`, label: '', kind: 'short', required: false }])
  }

  function update(index: number, patch: Partial<CustomQuestion>) {
    onChange(questions.map((q, i) => (i === index ? { ...q, ...patch } : q)))
  }

  function remove(index: number) {
    onChange(questions.filter((_, i) => i !== index))
  }

  return (
    <div className="editor-panel">
      <div className="editor-panel-title">Extra questions (optional, up to {MAX_CUSTOM_QUESTIONS})</div>
      <span className="editor-hint">Add specific questions for this call without changing code.</span>

      {questions.map((q, i) => (
        <div key={q.id} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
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
              aria-label={`Answer length for question ${i + 1}`}
              className="editor-select"
              style={{ width: 'auto', flex: '0 0 160px' }}
              value={q.kind}
              onChange={(e) => update(i, { kind: e.target.value === 'long' ? 'long' : 'short' })}
            >
              <option value="short">Short answer</option>
              <option value="long">Paragraph</option>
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
        </div>
      ))}

      {questions.length < MAX_CUSTOM_QUESTIONS && (
        <button type="button" className="dash-edit-link" style={{ width: 'fit-content' }} onClick={add}>
          + Add question
        </button>
      )}
    </div>
  )
}
